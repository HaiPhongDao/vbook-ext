load('config.js');

function execute(url) {
    let id = bookId(url);
    if (!id) {
        return Response.error('[qt] Không tách được ID từ: ' + url);
    }

    let doc = getDoc(bookUrl(id));
    if (!doc) {
        return Response.error('[qt] Không tải được trang truyện: ' + abs(bookUrl(id)));
    }

    let name = firstText(doc, '.itemtxt h1 a');
    if (!name) {
        name = firstText(doc, '.itemtxt h3 a');
    }
    if (name.length === 0) {
        return Response.error('[qt] Không đọc được tên truyện.');
    }

    let author = '';
    doc.select('.itemtxt p').forEach(p => {
        if (author) {
            return;
        }
        let t = p.text();
        if (t && /^\s*作者\s*[：:]/.test(t)) {
            author = stripLabel(t.trim());
        }
    });

    let cover = absImg(doc.select('div.item img').attr('src'));

    return Response.success({
        name: name,
        author: author,
        cover: cover,
        host: BASE_URL,
        description: 'Công cụ dò tên riêng chưa có trong từ điển Quick Translator. '
            + 'Mở một mục ở danh sách bên dưới để quét.',
        detail: 'Tác giả: ' + author,
        ongoing: true
    });
}
