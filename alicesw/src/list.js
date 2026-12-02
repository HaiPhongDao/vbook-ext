load('config.js');

function execute(url, page) {
    var p = page ? parseInt(page, 10) : 1;
    if (isNaN(p) || p < 1) {
        p = 1;
    }

    var base = url ? String(url) : '/api/v1/books?sort_by=last_chapter_at';
    var sep = base.indexOf('?') === -1 ? '?' : '&';
    var target = base + sep + 'page=' + p + '&page_size=20';

    var res = getJson(target);
    if (!res || !res.data) {
        return Response.error('[list] Không tải được danh sách: ' + abs(target));
    }

    var rawList = res.data.books || res.data.items || [];
    var books = [];
    var seen = {};
    for (var i = 0; i < rawList.length; i++) {
        var mapped = mapBook(rawList[i]);
        if (!mapped || seen[mapped.link]) {
            continue;
        }
        seen[mapped.link] = true;
        books.push(mapped);
    }

    var totalPages = res.data.total_pages || res.data.max_page || 0;
    var next = null;
    if (totalPages > 0) {
        if (p < totalPages) {
            next = String(p + 1);
        }
    } else if (rawList.length >= 20) {
        next = String(p + 1);
    }

    return Response.success(books, next);
}
