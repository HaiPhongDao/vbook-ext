load('config.js');

// Trả đầy đủ toàn bộ mục lục qua /api/v1/books/<id>/chapters trong 1 request.
// (HTML của trang /books/<book_no> bị cắt còn 10 chương đầu khi chưa bấm "展开全部".)
function execute(url) {
    var bookId = resolveBookId(url);
    if (!bookId) {
        return Response.error('[toc] Không tìm được ID truyện từ: ' + url);
    }

    var res = getJson('/api/v1/books/' + bookId + '/chapters');
    if (!res || !res.data || !res.data.length) {
        return Response.error('[toc] Không tải được mục lục cho truyện #' + bookId);
    }

    var chapters = [];
    var seen = {};
    for (var i = 0; i < res.data.length; i++) {
        var c = res.data[i];
        if (!c || !c.chapter_no) {
            continue;
        }
        var fullUrl = BASE_URL + '/read/' + c.chapter_no;
        if (seen[fullUrl]) {
            continue;
        }
        seen[fullUrl] = true;

        var title = c.display_title || c.title || ('第' + (c.display_number || c.chapter_number || (i + 1)) + '章');
        title = stripWatermark(String(title)).trim();
        if (c.is_free === false && c.is_unlocked !== true) {
            title = '[VIP] ' + title;
        }

        chapters.push({
            name: title,
            url: fullUrl,
            host: BASE_URL
        });
    }

    if (chapters.length === 0) {
        return Response.error('[toc] Mục lục trống cho truyện #' + bookId);
    }

    return Response.success(chapters);
}
