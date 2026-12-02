load('config.js');

function execute(key, page) {
    if (!key || String(key).trim().length === 0) {
        return Response.error('[search] Chưa nhập từ khoá.');
    }

    var p = page ? parseInt(page, 10) : 1;
    if (isNaN(p) || p < 1) {
        p = 1;
    }

    var target = '/api/v1/search?q=' + encodeURIComponent(String(key).trim())
        + '&page=' + p + '&page_size=20';

    var res = getJson(target);
    if (!res || !res.data) {
        return Response.error('[search] Không gọi được API tìm kiếm AliceSW.');
    }

    var items = res.data.items || [];
    var books = [];
    var seen = {};
    for (var i = 0; i < items.length; i++) {
        var mapped = mapBook(items[i]);
        if (!mapped || seen[mapped.link]) {
            continue;
        }
        seen[mapped.link] = true;
        books.push(mapped);
    }

    var totalPages = res.data.total_pages || res.data.max_page || 0;
    var next = (totalPages > 0 && p < totalPages) ? String(p + 1) : null;

    return Response.success(books, next);
}
