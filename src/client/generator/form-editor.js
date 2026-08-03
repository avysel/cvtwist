/**
 * JSON Resume form editor: sections, fields, repeatable lists,
 * and sync with the normalized model (resume-form).
 */
import {
  normalizeResume,
  pruneResume,
  emptyProfile,
  emptyWork,
  emptyVolunteer,
  emptyEducation,
  emptyAward,
  emptyCertificate,
  emptyPublication,
  emptySkill,
  emptyLanguage,
  emptyInterest,
  emptyReference,
  emptyProject,
  linesToArray,
  arrayToLines,
  csvToArray,
  arrayToCsv,
} from '../../lib/resume/resume-form.js';
import { setTooltip } from '../shell/tooltip.js';

function el(tag, className, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const child of children) {
    if (typeof child === 'string') node.appendChild(document.createTextNode(child));
    else if (child) node.appendChild(child);
  }
  return node;
}

function field(labelText, control, { full } = {}) {
  const label = el('label', full ? 'form-field form-field--full' : 'form-field');
  label.appendChild(el('span', 'form-field__label', [labelText]));
  label.appendChild(control);
  return label;
}

function input(type, value, onInput) {
  const node = el('input', 'form-input');
  node.type = type;
  node.value = value ?? '';
  node.addEventListener('input', () => onInput(node.value));
  return node;
}

function textArea(value, onInput, rows = 3) {
  const node = el('textarea', 'form-input form-input--textarea');
  node.rows = rows;
  node.value = value ?? '';
  node.addEventListener('input', () => onInput(node.value));
  return node;
}

const SECTION_IDS = [
  'basics',
  'work',
  'volunteer',
  'education',
  'awards',
  'certificates',
  'publications',
  'skills',
  'languages',
  'interests',
  'references',
  'projects',
];

/** Repeatable lists keyed for per-item collapse state. */
const ITEM_LIST_GETTERS = [
  { listId: 'basics:profiles', getItems: (r) => r.basics.profiles },
  { listId: 'work', getItems: (r) => r.work },
  { listId: 'volunteer', getItems: (r) => r.volunteer },
  { listId: 'education', getItems: (r) => r.education },
  { listId: 'awards', getItems: (r) => r.awards },
  { listId: 'certificates', getItems: (r) => r.certificates },
  { listId: 'publications', getItems: (r) => r.publications },
  { listId: 'skills', getItems: (r) => r.skills },
  { listId: 'languages', getItems: (r) => r.languages },
  { listId: 'interests', getItems: (r) => r.interests },
  { listId: 'references', getItems: (r) => r.references },
  { listId: 'projects', getItems: (r) => r.projects },
];

export function createFormEditor(container, { onChange, confirmRemove }) {
  let resume = normalizeResume({ basics: { name: '' } });
  let labels = {};
  let mounted = false;
  const sectionOpen = new Map(SECTION_IDS.map((id) => [id, true]));
  /** Collapsed item keys: `${listId}:${index}` (default open). */
  const itemCollapsed = new Set();

  function itemKey(listId, index) {
    return `${listId}:${index}`;
  }

  function isItemOpen(listId, index) {
    return !itemCollapsed.has(itemKey(listId, index));
  }

  function toggleItem(listId, index) {
    const key = itemKey(listId, index);
    if (itemCollapsed.has(key)) itemCollapsed.delete(key);
    else itemCollapsed.add(key);
    refresh();
  }

  function remapItemCollapsed(listId, from, to) {
    const fromKey = itemKey(listId, from);
    const toKey = itemKey(listId, to);
    const fromCollapsed = itemCollapsed.has(fromKey);
    const toCollapsed = itemCollapsed.has(toKey);
    itemCollapsed.delete(fromKey);
    itemCollapsed.delete(toKey);
    if (fromCollapsed) itemCollapsed.add(toKey);
    if (toCollapsed) itemCollapsed.add(fromKey);
  }

  function shiftItemCollapsedOnRemove(listId, removedIndex, length) {
    itemCollapsed.delete(itemKey(listId, removedIndex));
    for (let i = removedIndex + 1; i < length; i += 1) {
      const key = itemKey(listId, i);
      if (itemCollapsed.has(key)) {
        itemCollapsed.delete(key);
        itemCollapsed.add(itemKey(listId, i - 1));
      }
    }
  }

  function shiftItemCollapsedOnInsert(listId, length) {
    for (let i = length - 1; i >= 0; i -= 1) {
      const key = itemKey(listId, i);
      if (itemCollapsed.has(key)) {
        itemCollapsed.delete(key);
        itemCollapsed.add(itemKey(listId, i + 1));
      }
    }
  }

  function addItem(listId, array, item) {
    shiftItemCollapsedOnInsert(listId, array.length);
    array.unshift(item);
    refresh();
    emit();
  }

  function removeItem(listId, array, index) {
    shiftItemCollapsedOnRemove(listId, index, array.length);
    array.splice(index, 1);
    refresh();
    emit();
  }

  function L(key) {
    return labels[key] ?? '';
  }

  function emit() {
    onChange?.(pruneResume(resume));
  }

  function iconGlyph(char, className = 'form-btn__glyph') {
    return el('span', className, [char]);
  }

  function chevronGlyph() {
    const wrap = el('span', 'form-btn__glyph form-chevron');
    wrap.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 12 12');
    svg.setAttribute('width', '12');
    svg.setAttribute('height', '12');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    /* Filled triangle geometrically centered in the 12×12 viewBox. */
    path.setAttribute('d', 'M1.5 2.8h9L6 9.2z');
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    wrap.appendChild(svg);
    return wrap;
  }

  function addBtn(label, onClick) {
    const btn = el('button', 'form-btn form-btn--add form-btn--icon', [iconGlyph('+')]);
    btn.type = 'button';
    setTooltip(btn, label);
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', onClick);
    return btn;
  }

  function removeBtn(itemTitle, onClick) {
    const btn = el('button', 'form-btn form-btn--remove form-btn--icon', [iconGlyph('✕')]);
    const ariaLabel = `${L('remove', 'Remove')}: ${itemTitle}`;
    btn.type = 'button';
    setTooltip(btn, ariaLabel);
    btn.setAttribute('aria-label', ariaLabel);
    btn.addEventListener('click', async (event) => {
      event.stopPropagation();
      const message = L('removeConfirm', 'Remove "{name}"?').replace('{name}', itemTitle);
      if (confirmRemove) {
        if (await confirmRemove(message)) onClick();
      } else if (window.confirm(message)) {
        onClick();
      }
    });
    return btn;
  }

  function isSectionOpen(sectionId) {
    return sectionOpen.get(sectionId) !== false;
  }

  function refresh() {
    if (mounted) render();
  }

  function toggleSection(sectionId) {
    sectionOpen.set(sectionId, !isSectionOpen(sectionId));
    refresh();
  }

  function collectItemKeys() {
    const keys = [];
    for (const { listId, getItems } of ITEM_LIST_GETTERS) {
      const items = getItems(resume);
      for (let index = 0; index < items.length; index += 1) {
        keys.push(itemKey(listId, index));
      }
    }
    return keys;
  }

  function collapseAll() {
    for (const sectionId of SECTION_IDS) sectionOpen.set(sectionId, false);
    itemCollapsed.clear();
    for (const key of collectItemKeys()) itemCollapsed.add(key);
    refresh();
  }

  function expandAll() {
    for (const sectionId of SECTION_IDS) sectionOpen.set(sectionId, true);
    itemCollapsed.clear();
    refresh();
  }

  function toolbarBtn(label, onClick) {
    const btn = el('button', 'form-btn form-btn--toolbar', [label]);
    btn.type = 'button';
    setTooltip(btn, label);
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', onClick);
    return btn;
  }

  function renderToolbar() {
    const bar = el('div', 'form-toolbar');
    const actions = el('div', 'form-toolbar__actions');
    actions.appendChild(toolbarBtn(L('collapseAll', 'Collapse all'), collapseAll));
    actions.appendChild(toolbarBtn(L('expandAll', 'Expand all'), expandAll));
    bar.appendChild(actions);
    return bar;
  }

  function collapseBtn(itemTitle, open, onClick, { controlsId } = {}) {
    const label = (open
      ? L('sectionCollapse', 'Collapse {title}')
      : L('sectionExpand', 'Expand {title}')
    ).replace('{title}', itemTitle);
    const btn = el('button', 'form-btn form-btn--collapse form-btn--icon');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', label);
    if (controlsId) btn.setAttribute('aria-controls', controlsId);
    setTooltip(btn, label);
    btn.appendChild(chevronGlyph());
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      onClick();
    });
    return btn;
  }

  function section(sectionId, title, addLabel, onAdd, bodyChildren) {
    const open = isSectionOpen(sectionId);
    const bodyId = `form-section-${sectionId}`;
    const wrap = el('section', open ? 'form-section' : 'form-section form-section--collapsed');

    const head = el('div', 'form-section__head');
    head.addEventListener('click', () => toggleSection(sectionId));

    const headStart = el('div', 'form-section__head-start', [
      el('h2', 'form-section__title', [title]),
    ]);
    head.appendChild(headStart);

    const actions = el('div', 'form-section__actions');
    actions.addEventListener('click', (event) => event.stopPropagation());
    actions.appendChild(collapseBtn(title, open, () => toggleSection(sectionId), {
      controlsId: bodyId,
    }));
    if (onAdd) {
      const add = addBtn(addLabel, onAdd);
      actions.appendChild(add);
    }
    head.appendChild(actions);

    const body = el('div', 'form-section__body', bodyChildren);
    body.id = bodyId;
    wrap.append(head, body);
    return wrap;
  }

  function moveItem(listId, array, index, delta) {
    const target = index + delta;
    if (target < 0 || target >= array.length) return;
    remapItemCollapsed(listId, index, target);
    const [item] = array.splice(index, 1);
    array.splice(target, 0, item);
    refresh();
    emit();
  }

  function moveBtn(direction, itemTitle, onClick) {
    const isUp = direction === 'up';
    const label = (isUp ? L('moveUp', 'Move up') : L('moveDown', 'Move down'))
      .replace('{name}', itemTitle);
    const btn = el('button', 'form-btn form-btn--move form-btn--icon', [iconGlyph(isUp ? '↑' : '↓')]);
    btn.type = 'button';
    setTooltip(btn, label);
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      onClick();
    });
    return btn;
  }

  function reorderControls(itemTitle, listId, index, total, array) {
    if (total <= 1) return null;
    const wrap = el('div', 'form-card__reorder');
    if (index > 0) {
      wrap.appendChild(moveBtn('up', itemTitle, () => moveItem(listId, array, index, -1)));
    }
    if (index < total - 1) {
      wrap.appendChild(moveBtn('down', itemTitle, () => moveItem(listId, array, index, 1)));
    }
    return wrap;
  }

  function card(title, onRemove, children, { index, total, array, listId } = {}) {
    const open = listId != null ? isItemOpen(listId, index) : true;
    const bodyId = listId != null ? `form-card-${listId}-${index}` : undefined;
    const wrap = el('article', open ? 'form-card' : 'form-card form-card--collapsed');

    const head = el('div', 'form-card__head');
    if (listId != null) {
      head.classList.add('form-card__head--collapsible');
      head.addEventListener('click', () => toggleItem(listId, index));
    }
    head.appendChild(el('h3', 'form-card__title', [title]));

    const actions = el('div', 'form-card__actions');
    actions.addEventListener('click', (event) => event.stopPropagation());
    if (listId != null) {
      actions.appendChild(collapseBtn(title, open, () => toggleItem(listId, index), {
        controlsId: bodyId,
      }));
    }
    const reorder = array != null && listId != null && total > 1
      ? reorderControls(title, listId, index, total, array)
      : null;
    if (reorder) actions.appendChild(reorder);
    actions.appendChild(removeBtn(title, onRemove));
    head.appendChild(actions);

    wrap.appendChild(head);
    const body = el('div', 'form-card__body', children);
    if (bodyId) body.id = bodyId;
    wrap.appendChild(body);
    return wrap;
  }

  function renderBasics() {
    const b = resume.basics;
    const loc = b.location;
    const fields = el('div', 'form-grid');

    fields.appendChild(field(L('fieldName', 'Name'), input('text', b.name, (v) => {
      b.name = v;
      emit();
    })));
    fields.appendChild(field(L('fieldLabel', 'Title'), input('text', b.label, (v) => {
      b.label = v;
      emit();
    })));
    fields.appendChild(field(L('fieldImage', 'Photo URL'), input('url', b.image, (v) => {
      b.image = v;
      emit();
    })));
    fields.appendChild(field(L('fieldEmail', 'Email'), input('email', b.email, (v) => {
      b.email = v;
      emit();
    })));
    fields.appendChild(field(L('fieldPhone', 'Phone'), input('text', b.phone, (v) => {
      b.phone = v;
      emit();
    })));
    fields.appendChild(field(L('fieldUrl', 'Website'), input('url', b.url, (v) => {
      b.url = v;
      emit();
    })));
    fields.appendChild(field(L('fieldAddress', 'Address'), input('text', loc.address, (v) => {
      loc.address = v;
      emit();
    })));
    fields.appendChild(field(L('fieldPostalCode', 'Postal code'), input('text', loc.postalCode, (v) => {
      loc.postalCode = v;
      emit();
    })));
    fields.appendChild(field(L('fieldCity', 'City'), input('text', loc.city, (v) => {
      loc.city = v;
      emit();
    })));
    fields.appendChild(field(L('fieldCountry', 'Country code'), input('text', loc.countryCode, (v) => {
      loc.countryCode = v;
      emit();
    })));
    fields.appendChild(field(L('fieldRegion', 'Region'), input('text', loc.region, (v) => {
      loc.region = v;
      emit();
    })));
    fields.appendChild(field(L('fieldSummary', 'Summary'), textArea(b.summary, (v) => {
      b.summary = v;
      emit();
    }, 5), { full: true }));

    const profilesWrap = el('div', 'form-subsection');
    const profilesHead = el('div', 'form-subsection__head');
    profilesHead.appendChild(el('h3', 'form-subsection__title', [L('sectionProfiles', 'Profiles')]));
    profilesHead.appendChild(addBtn(L('addProfile', 'Add profile'), () => {
      addItem('basics:profiles', b.profiles, emptyProfile());
    }));
    profilesWrap.appendChild(profilesHead);
    const profileList = el('div', 'form-card-list');
    b.profiles.forEach((profile, index) => {
      profileList.appendChild(card(
        profile.network || `${L('profile', 'Profile')} ${index + 1}`,
        () => removeItem('basics:profiles', b.profiles, index),
        [
          field(L('fieldNetwork', 'Network'), input('text', profile.network, (v) => {
            profile.network = v;
            emit();
          })),
          field(L('fieldUsername', 'Username'), input('text', profile.username, (v) => {
            profile.username = v;
            emit();
          })),
          field(L('fieldProfileUrl', 'URL'), input('url', profile.url, (v) => {
            profile.url = v;
            emit();
          })),
        ],
        { index, total: b.profiles.length, array: b.profiles, listId: 'basics:profiles' }
      ));
    });
    profilesWrap.appendChild(profileList);

    const body = el('div', '', [fields, profilesWrap]);
    return section('basics', L('sectionBasics', 'Identity'), null, null, [body]);
  }

  function renderWork() {
    const list = el('div', 'form-card-list');
    resume.work.forEach((item, index) => {
      list.appendChild(card(
        item.position || item.name || `${L('work', 'Experience')} ${index + 1}`,
        () => removeItem('work', resume.work, index),
        [
          el('div', 'form-grid', [
            field(L('fieldPosition', 'Position'), input('text', item.position, (v) => {
              item.position = v;
              emit();
            })),
            field(L('fieldCompany', 'Company'), input('text', item.name, (v) => {
              item.name = v;
              emit();
            })),
            field(L('fieldWorkUrl', 'Company URL'), input('url', item.url, (v) => {
              item.url = v;
              emit();
            })),
            field(L('fieldStartDate', 'Start'), input('text', item.startDate, (v) => {
              item.startDate = v;
              emit();
            })),
            field(L('fieldEndDate', 'End'), input('text', item.endDate, (v) => {
              item.endDate = v;
              emit();
            })),
            field(L('fieldWorkLocation', 'Location'), input('text', item.location, (v) => {
              item.location = v;
              emit();
            })),
          ]),
          field(L('fieldWorkDescription', 'Company description'), input('text', item.description, (v) => {
            item.description = v;
            emit();
          })),
          field(L('fieldWorkSummary', 'Summary'), textArea(item.summary, (v) => {
            item.summary = v;
            emit();
          }, 2)),
          field(L('fieldHighlights', 'Highlights'), textArea(arrayToLines(item.highlights), (v) => {
            item.highlights = linesToArray(v);
            emit();
          }, 4)),
          el('p', 'form-hint', [L('highlightsHint', 'One bullet per line')]),
        ],
        { index, total: resume.work.length, array: resume.work, listId: 'work' }
      ));
    });
    return section(
      'work',
      L('sectionWork', 'Experience'),
      L('addWork', 'Add experience'),
      () => addItem('work', resume.work, emptyWork()),
      [list]
    );
  }

  function renderVolunteer() {
    const list = el('div', 'form-card-list');
    resume.volunteer.forEach((item, index) => {
      list.appendChild(card(
        item.position || item.organization || `${L('volunteer', 'Volunteer')} ${index + 1}`,
        () => removeItem('volunteer', resume.volunteer, index),
        [
          el('div', 'form-grid', [
            field(L('fieldPosition', 'Position'), input('text', item.position, (v) => {
              item.position = v;
              emit();
            })),
            field(L('fieldOrganization', 'Organization'), input('text', item.organization, (v) => {
              item.organization = v;
              emit();
            })),
            field(L('fieldVolunteerUrl', 'URL'), input('url', item.url, (v) => {
              item.url = v;
              emit();
            })),
            field(L('fieldStartDate', 'Start'), input('text', item.startDate, (v) => {
              item.startDate = v;
              emit();
            })),
            field(L('fieldEndDate', 'End'), input('text', item.endDate, (v) => {
              item.endDate = v;
              emit();
            })),
          ]),
          field(L('fieldVolunteerSummary', 'Summary'), textArea(item.summary, (v) => {
            item.summary = v;
            emit();
          }, 2)),
          field(L('fieldHighlights', 'Highlights'), textArea(arrayToLines(item.highlights), (v) => {
            item.highlights = linesToArray(v);
            emit();
          }, 4)),
          el('p', 'form-hint', [L('highlightsHint', 'One bullet per line')]),
        ],
        { index, total: resume.volunteer.length, array: resume.volunteer, listId: 'volunteer' }
      ));
    });
    return section(
      'volunteer',
      L('sectionVolunteer', 'Volunteer'),
      L('addVolunteer', 'Add volunteer experience'),
      () => addItem('volunteer', resume.volunteer, emptyVolunteer()),
      [list]
    );
  }

  function renderEducation() {
    const list = el('div', 'form-card-list');
    resume.education.forEach((item, index) => {
      list.appendChild(card(
        item.institution || `${L('education', 'Education')} ${index + 1}`,
        () => removeItem('education', resume.education, index),
        [
          el('div', 'form-grid', [
            field(L('fieldInstitution', 'Institution'), input('text', item.institution, (v) => {
              item.institution = v;
              emit();
            })),
            field(L('fieldStudyType', 'Degree'), input('text', item.studyType, (v) => {
              item.studyType = v;
              emit();
            })),
            field(L('fieldArea', 'Field'), input('text', item.area, (v) => {
              item.area = v;
              emit();
            })),
            field(L('fieldEducationUrl', 'URL'), input('url', item.url, (v) => {
              item.url = v;
              emit();
            })),
            field(L('fieldScore', 'Score'), input('text', item.score, (v) => {
              item.score = v;
              emit();
            })),
            field(L('fieldStartDate', 'Start'), input('text', item.startDate, (v) => {
              item.startDate = v;
              emit();
            })),
            field(L('fieldEndDate', 'End'), input('text', item.endDate, (v) => {
              item.endDate = v;
              emit();
            })),
          ]),
          field(L('fieldCourses', 'Courses'), textArea(arrayToLines(item.courses), (v) => {
            item.courses = linesToArray(v);
            emit();
          }, 3)),
          el('p', 'form-hint', [L('coursesHint', 'One course per line')]),
        ],
        { index, total: resume.education.length, array: resume.education, listId: 'education' }
      ));
    });
    return section(
      'education',
      L('sectionEducation', 'Education'),
      L('addEducation', 'Add education'),
      () => addItem('education', resume.education, emptyEducation()),
      [list]
    );
  }

  function renderSkills() {
    const list = el('div', 'form-card-list');
    resume.skills.forEach((item, index) => {
      list.appendChild(card(
        item.name || `${L('skills', 'Skills')} ${index + 1}`,
        () => removeItem('skills', resume.skills, index),
        [
          field(L('fieldSkillName', 'Category'), input('text', item.name, (v) => {
            item.name = v;
            emit();
          })),
          field(L('fieldSkillLevel', 'Level'), input('text', item.level, (v) => {
            item.level = v;
            emit();
          })),
          field(L('fieldKeywords', 'Keywords'), input('text', arrayToCsv(item.keywords), (v) => {
            item.keywords = csvToArray(v);
            emit();
          })),
          el('p', 'form-hint', [L('keywordsHint', 'Comma-separated')]),
        ],
        { index, total: resume.skills.length, array: resume.skills, listId: 'skills' }
      ));
    });
    return section(
      'skills',
      L('sectionSkills', 'Skills'),
      L('addSkill', 'Add skill group'),
      () => addItem('skills', resume.skills, emptySkill()),
      [list]
    );
  }

  function renderLanguages() {
    const list = el('div', 'form-card-list');
    resume.languages.forEach((item, index) => {
      list.appendChild(card(
        item.language || `${L('language', 'Language')} ${index + 1}`,
        () => removeItem('languages', resume.languages, index),
        [
          el('div', 'form-grid', [
            field(L('fieldLanguage', 'Language'), input('text', item.language, (v) => {
              item.language = v;
              emit();
            })),
            field(L('fieldFluency', 'Fluency'), input('text', item.fluency, (v) => {
              item.fluency = v;
              emit();
            })),
          ]),
        ],
        { index, total: resume.languages.length, array: resume.languages, listId: 'languages' }
      ));
    });
    return section(
      'languages',
      L('sectionLanguages', 'Languages'),
      L('addLanguage', 'Add language'),
      () => addItem('languages', resume.languages, emptyLanguage()),
      [list]
    );
  }

  function renderAwards() {
    const list = el('div', 'form-card-list');
    resume.awards.forEach((item, index) => {
      list.appendChild(card(
        item.title || `${L('award', 'Award')} ${index + 1}`,
        () => removeItem('awards', resume.awards, index),
        [
          el('div', 'form-grid', [
            field(L('fieldAwardTitle', 'Title'), input('text', item.title, (v) => {
              item.title = v;
              emit();
            })),
            field(L('fieldAwardDate', 'Date'), input('text', item.date, (v) => {
              item.date = v;
              emit();
            })),
            field(L('fieldAwarder', 'Awarder'), input('text', item.awarder, (v) => {
              item.awarder = v;
              emit();
            })),
          ]),
          field(L('fieldAwardSummary', 'Summary'), textArea(item.summary, (v) => {
            item.summary = v;
            emit();
          }, 2)),
        ],
        { index, total: resume.awards.length, array: resume.awards, listId: 'awards' }
      ));
    });
    return section(
      'awards',
      L('sectionAwards', 'Awards'),
      L('addAward', 'Add award'),
      () => addItem('awards', resume.awards, emptyAward()),
      [list]
    );
  }

  function renderCertificates() {
    const list = el('div', 'form-card-list');
    resume.certificates.forEach((item, index) => {
      list.appendChild(card(
        item.name || `${L('certificate', 'Certificate')} ${index + 1}`,
        () => removeItem('certificates', resume.certificates, index),
        [
          el('div', 'form-grid', [
            field(L('fieldCertificateName', 'Name'), input('text', item.name, (v) => {
              item.name = v;
              emit();
            })),
            field(L('fieldCertificateDate', 'Date'), input('text', item.date, (v) => {
              item.date = v;
              emit();
            })),
            field(L('fieldIssuer', 'Issuer'), input('text', item.issuer, (v) => {
              item.issuer = v;
              emit();
            })),
            field(L('fieldCertificateUrl', 'URL'), input('url', item.url, (v) => {
              item.url = v;
              emit();
            })),
          ]),
        ],
        { index, total: resume.certificates.length, array: resume.certificates, listId: 'certificates' }
      ));
    });
    return section(
      'certificates',
      L('sectionCertificates', 'Certificates'),
      L('addCertificate', 'Add certificate'),
      () => addItem('certificates', resume.certificates, emptyCertificate()),
      [list]
    );
  }

  function renderPublications() {
    const list = el('div', 'form-card-list');
    resume.publications.forEach((item, index) => {
      list.appendChild(card(
        item.name || `${L('publication', 'Publication')} ${index + 1}`,
        () => removeItem('publications', resume.publications, index),
        [
          el('div', 'form-grid', [
            field(L('fieldPublicationName', 'Title'), input('text', item.name, (v) => {
              item.name = v;
              emit();
            })),
            field(L('fieldPublisher', 'Publisher'), input('text', item.publisher, (v) => {
              item.publisher = v;
              emit();
            })),
            field(L('fieldReleaseDate', 'Release date'), input('text', item.releaseDate, (v) => {
              item.releaseDate = v;
              emit();
            })),
            field(L('fieldPublicationUrl', 'URL'), input('url', item.url, (v) => {
              item.url = v;
              emit();
            })),
          ]),
          field(L('fieldPublicationSummary', 'Summary'), textArea(item.summary, (v) => {
            item.summary = v;
            emit();
          }, 2)),
        ],
        { index, total: resume.publications.length, array: resume.publications, listId: 'publications' }
      ));
    });
    return section(
      'publications',
      L('sectionPublications', 'Publications'),
      L('addPublication', 'Add publication'),
      () => addItem('publications', resume.publications, emptyPublication()),
      [list]
    );
  }

  function renderInterests() {
    const list = el('div', 'form-card-list');
    resume.interests.forEach((item, index) => {
      list.appendChild(card(
        item.name || `${L('interest', 'Interest')} ${index + 1}`,
        () => removeItem('interests', resume.interests, index),
        [
          field(L('fieldInterestName', 'Name'), input('text', item.name, (v) => {
            item.name = v;
            emit();
          })),
          field(L('fieldKeywords', 'Keywords'), input('text', arrayToCsv(item.keywords), (v) => {
            item.keywords = csvToArray(v);
            emit();
          })),
          el('p', 'form-hint', [L('keywordsHint', 'Comma-separated')]),
        ],
        { index, total: resume.interests.length, array: resume.interests, listId: 'interests' }
      ));
    });
    return section(
      'interests',
      L('sectionInterests', 'Interests'),
      L('addInterest', 'Add interest'),
      () => addItem('interests', resume.interests, emptyInterest()),
      [list]
    );
  }

  function renderReferences() {
    const list = el('div', 'form-card-list');
    resume.references.forEach((item, index) => {
      list.appendChild(card(
        item.name || `${L('reference', 'Reference')} ${index + 1}`,
        () => removeItem('references', resume.references, index),
        [
          field(L('fieldReferenceName', 'Name'), input('text', item.name, (v) => {
            item.name = v;
            emit();
          })),
          field(L('fieldReferenceText', 'Reference'), textArea(item.reference, (v) => {
            item.reference = v;
            emit();
          }, 3)),
        ],
        { index, total: resume.references.length, array: resume.references, listId: 'references' }
      ));
    });
    return section(
      'references',
      L('sectionReferences', 'References'),
      L('addReference', 'Add reference'),
      () => addItem('references', resume.references, emptyReference()),
      [list]
    );
  }

  function renderProjects() {
    const list = el('div', 'form-card-list');
    resume.projects.forEach((item, index) => {
      list.appendChild(card(
        item.name || `${L('project', 'Project')} ${index + 1}`,
        () => removeItem('projects', resume.projects, index),
        [
          el('div', 'form-grid', [
            field(L('fieldProjectName', 'Name'), input('text', item.name, (v) => {
              item.name = v;
              emit();
            })),
            field(L('fieldProjectUrl', 'URL'), input('url', item.url, (v) => {
              item.url = v;
              emit();
            })),
            field(L('fieldStartDate', 'Start'), input('text', item.startDate, (v) => {
              item.startDate = v;
              emit();
            })),
            field(L('fieldEndDate', 'End'), input('text', item.endDate, (v) => {
              item.endDate = v;
              emit();
            })),
          ]),
          field(L('fieldDescription', 'Description'), textArea(item.description, (v) => {
            item.description = v;
            emit();
          }, 2)),
          field(L('fieldProjectEntity', 'Entity'), input('text', item.entity, (v) => {
            item.entity = v;
            emit();
          })),
          field(L('fieldProjectType', 'Type'), input('text', item.type, (v) => {
            item.type = v;
            emit();
          })),
          field(L('fieldProjectRoles', 'Roles'), textArea(arrayToLines(item.roles), (v) => {
            item.roles = linesToArray(v);
            emit();
          }, 2)),
          el('p', 'form-hint', [L('rolesHint', 'One role per line')]),
          field(L('fieldProjectKeywords', 'Keywords'), input('text', arrayToCsv(item.keywords), (v) => {
            item.keywords = csvToArray(v);
            emit();
          })),
          el('p', 'form-hint', [L('keywordsHint', 'Comma-separated')]),
          field(L('fieldHighlights', 'Highlights'), textArea(arrayToLines(item.highlights), (v) => {
            item.highlights = linesToArray(v);
            emit();
          }, 3)),
          el('p', 'form-hint', [L('highlightsHint', 'One bullet per line')]),
        ],
        { index, total: resume.projects.length, array: resume.projects, listId: 'projects' }
      ));
    });
    return section(
      'projects',
      L('sectionProjects', 'Projects'),
      L('addProject', 'Add project'),
      () => addItem('projects', resume.projects, emptyProject()),
      [list]
    );
  }

  function render() {
    const fragment = document.createDocumentFragment();
    fragment.append(
      renderToolbar(),
      renderBasics(),
      renderWork(),
      renderVolunteer(),
      renderEducation(),
      renderAwards(),
      renderCertificates(),
      renderPublications(),
      renderSkills(),
      renderLanguages(),
      renderInterests(),
      renderReferences(),
      renderProjects()
    );
    container.replaceChildren(fragment);
  }

  function mount() {
    mounted = true;
    render();
  }

  function unmount() {
    if (!mounted) return;
    container.replaceChildren();
    mounted = false;
  }

  return {
    mount,
    unmount,
    setResume(data) {
      resume = normalizeResume(data);
      refresh();
    },
    getResume() {
      return pruneResume(resume);
    },
    setLabels(formLabels) {
      labels = formLabels || {};
      refresh();
    },
  };
}
