/** Shared print pagination rules — injected via print-utils.js into every rendered CV. */
export const PRINT_PAGINATION_CSS = `
@media print {
  /* Long sections: may span pages; each item stays intact */
  .section--splittable {
    break-inside: auto;
    page-break-inside: auto;
  }

  .section--splittable > h2 {
    break-after: avoid;
    page-break-after: avoid;
  }

  /* Title + first item: stay together when they fit; jump together when the first item is large */
  .section--splittable > h2 + .entry,
  .section--splittable > h2 + article,
  .section--splittable > h2 + .split__content > :first-child {
    break-before: avoid;
    page-break-before: avoid;
  }

  .section--splittable .entry,
  .section--splittable article,
  .section--splittable .work-block {
    break-inside: avoid;
    page-break-inside: avoid;
    orphans: 2;
    widows: 2;
  }

  .section--splittable .entry-row,
  .section--splittable .entry-head,
  .section--splittable .experience-header,
  .section--splittable .work-role__head,
  .section--splittable .bubble-card-head {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  /* Short sections: keep on one page (designed to fit; browser may split if exceptional) */
  .section--atomic {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`;
