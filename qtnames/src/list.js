load('config.js');

function execute(url, page) {
    let target = page ? page : (url ? url : '/');

    let doc = getDoc(target);
    if (!doc) {
        return Response.error('[qt] Không tải được: ' + abs(target));
    }

    let books = parseList(doc);
    if (books.length === 0) {
        return Response.error('[qt] Không thấy truyện nào: ' + abs(target));
    }

    let next = null;
    doc.select('a').forEach(e => {
        if (next) {
            return;
        }
        let t = e.text();
        if (t && t.indexOf('下一页') !== -1) {
            let href = e.attr('href');
            if (href && (href.charAt(0) === '/' || href.indexOf('http') === 0)) {
                next = abs(href);
            }
        }
    });

    return Response.success(books, next);
}
