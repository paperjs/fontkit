import * as r from 'restructure';

let SVGDocumentRecord = new r.Struct({
  startGlyphID: r.uint16,
  endGlyphID: r.uint16,
  svgDoc: new r.Pointer(
    r.uint32,
    new r.Buffer((t) => t.svgDocLength),
    // Lazy, as its length only follows after it:
    { type: 'parent', lazy: true },
  ),
  svgDocLength: r.uint32,
});

let SVGDocumentList = new r.Struct({
  numEntries: r.uint16,
  documentRecords: new r.Array(SVGDocumentRecord, 'numEntries'),
});

export default new r.Struct({
  version: r.uint16,
  svgDocumentList: new r.Pointer(r.uint32, SVGDocumentList),
  reserved: new r.Reserved(r.uint32),
});
