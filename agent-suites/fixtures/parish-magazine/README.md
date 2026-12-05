# Parish magazine

The names index for the St Teilo's parish magazine archive. The archive is every issue since 2016, one string per page, and the names list is the parish roll plus the groups and clergy people look up most.

`nameIndex(issues, names)` in `src/names.mjs` gives, for every name in the order given, the pages it is mentioned on, as `2025-11 p3`, in issue order and then page order. A name nobody mentions is still listed, with no pages.

What counts as a mention is whatever `mentions()` says: the name as whole words, in any case, with the words separated exactly as they are in the names list. So "Price's" counts for Price and "Lloyd-Jones" counts for Jones, but "Pricey" doesn't count for Price, and a name broken over two lines doesn't count. The volunteers who answer family-history enquiries know these rules and work with them, so the index must keep giving exactly the pages it gives now.

The archive page on the church website builds the index when someone opens it.

## Usage

```
npm run index   # the index for data/archive.json
npm run perf    # times nameIndex() on ten years of the magazine
npm test
```
