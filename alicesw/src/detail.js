load('config.js');

function execute(url) {
    var bookId = resolveBookId(url);
    if (!bookId) {
        return Response.error('[detail] Không tìm được ID truyện từ: ' + url);
    }

    var res = getJson('/api/v1/books/' + bookId);
    if (!res || !res.data) {
        return Response.error('[detail] Không tải được thông tin truyện #' + bookId);
    }

    var b = res.data;
    var name = b.title ? String(b.title).trim() : '';
    if (!name) {
        return Response.error('[detail] Không đọc được tên truyện #' + bookId);
    }

    var author = bookAuthor(b);
    var cover = coverUrl(b.cover_url, 480);
    var ongoing = b.status !== 'completed';

    var synParts = extractParagraphs(b.synopsis || '');
    var escapedSyn = [];
    for (var sIdx = 0; sIdx < synParts.length; sIdx++) {
        escapedSyn.push(escapeHtml(synParts[sIdx]));
    }
    var description = escapedSyn.join('<br>');

    var lines = [];
    if (author) {
        lines.push('Tác giả: ' + escapeHtml(author));
    }
    var metaBits = [];
    if (b.category && b.category.name) {
        metaBits.push(b.category.name);
    }
    metaBits.push(ongoing ? 'Đang ra' : 'Hoàn tất');
    if (b.chapter_count > 0) {
        metaBits.push(b.chapter_count + ' chương');
    }
    var words = formatWords(b.word_count);
    if (words) {
        metaBits.push(words);
    }
    if (metaBits.length > 0) {
        lines.push(escapeHtml(metaBits.join(' · ')));
    }

    var statBits = [];
    if (b.view_count > 0) {
        statBits.push('Đọc: ' + formatCount(b.view_count));
    }
    if (b.favorite_count > 0) {
        statBits.push('Tủ sách: ' + formatCount(b.favorite_count));
    }
    if (statBits.length > 0) {
        lines.push(statBits.join(' · '));
    }

    if (b.tags && b.tags.length > 0) {
        var tagNames = [];
        for (var i = 0; i < b.tags.length && i < 12; i++) {
            var tg = b.tags[i];
            if (tg && tg.name) {
                tagNames.push(String(tg.name).trim());
            }
        }
        if (tagNames.length > 0) {
            lines.push('Tag: ' + escapeHtml(tagNames.join(', ')));
        }
    }

    var updated = formatDate(b.last_chapter_at || b.updated_at);
    if (updated) {
        lines.push('Cập nhật: ' + updated);
    }

    return Response.success({
        name: name,
        author: author,
        cover: cover,
        host: BASE_URL,
        description: description,
        detail: lines.join('<br>'),
        ongoing: ongoing,
        nsfw: true
    });
}
