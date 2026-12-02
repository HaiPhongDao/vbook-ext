load('config.js');

// Gộp đoạn ngắn thành khối dài hơn cho TTS khi người dùng bật MERGE_TTS.
function mergeBlocks(parts, min) {
    if (min <= 0) {
        return parts;
    }
    var out = [];
    var buf = '';
    for (var i = 0; i < parts.length; i++) {
        buf = buf.length === 0 ? parts[i] : (buf + '<br>' + parts[i]);
        if (buf.length >= min) {
            out.push(buf);
            buf = '';
        }
    }
    if (buf.length > 0) {
        out.push(buf);
    }
    return out;
}

function execute(url) {
    var chapNo = extractChapterNo(url);
    if (!chapNo) {
        return Response.error('[chap] Không tách được mã chương từ: ' + url);
    }

    var res = getJson('/api/v1/chapters/' + chapNo);
    if (!res || !res.data) {
        return Response.error('[chap] Không tải được chương #' + chapNo);
    }

    if (res.data.can_read === false) {
        return Response.error('[chap] Chương này yêu cầu VIP hoặc đăng nhập trên AliceSW.');
    }

    var raw = stripWatermark(res.data.content || '');
    if (!raw || raw.trim().length === 0) {
        return Response.error('[chap] Nội dung chương trống (#' + chapNo + ').');
    }

    var lines = raw.split(/\r?\n/);
    var parts = [];
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i].replace(/^\s+|\s+$/g, '');
        if (line.length > 0) {
            parts.push(escapeHtml(line));
        }
    }

    if (parts.length === 0) {
        return Response.error('[chap] Không tách được đoạn văn nào từ chương #' + chapNo);
    }

    var blocks = mergeBlocks(parts, mergeMin());
    var html = '';
    for (var j = 0; j < blocks.length; j++) {
        html += '<p>' + blocks[j] + '</p>';
    }

    return Response.success(html);
}
