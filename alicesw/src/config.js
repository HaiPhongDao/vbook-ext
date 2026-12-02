// AliceSW (爱丽丝书屋 - alicesw.com) - dùng chung cho mọi script.
//
// Site chạy Next.js SSR nhưng mở công khai REST API /api/v1/* (JSON UTF-8,
// không Cloudflare, không cần cookie). Dùng API trực tiếp thay vì cào HTML vì:
//   - Trang /books/<book_no> chỉ render sẵn 10 chương đầu trong HTML (nút
//     "展开全部"), còn /api/v1/books/<id>/chapters trả đủ toàn bộ chương trong
//     1 request (đã test truyện 6926 chương).
//   - Nội dung chương ở /api/v1/chapters/<chapter_no> có chèn ký tự zero-width
//     watermark (\u200b, \u200c, \u2063) giữa câu -> stripWatermark() lọc sạch
//     để QT/VietPhrase và TTS không bị gãy từ.
var BASE_URL = 'https://www.alicesw.com';

var UA = 'Mozilla/5.0 (Linux; Android 14; Poco X7 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36';

var TIMEOUT = 15000;

function abs(url) {
    if (!url) {
        return BASE_URL;
    }
    url = String(url);
    if (url.indexOf('http') === 0) {
        return url;
    }
    return BASE_URL + (url.charAt(0) === '/' ? url : '/' + url);
}

// Chuyển /api/v1/media/<hash> sang thumbnail JPEG (/api/v1/media/t/<size>/<hash>)
// để tải nhẹ hơn và tương thích tốt với bộ tải ảnh của vBook.
function coverUrl(raw, size) {
    if (!raw) {
        return '';
    }
    raw = String(raw).trim();
    if (!raw) {
        return '';
    }
    var m = raw.match(/\/api\/v1\/media\/([0-9a-f]+)$/i);
    if (m) {
        return BASE_URL + '/api/v1/media/t/' + (size || 256) + '/' + m[1];
    }
    if (raw.indexOf('//') === 0) {
        return 'https:' + raw;
    }
    return abs(raw);
}

function fetchJsonOnce(path) {
    var response = fetch(abs(path), {
        method: 'GET',
        timeout: TIMEOUT,
        headers: {
            'User-Agent': UA,
            'Referer': BASE_URL + '/',
            'Accept': 'application/json',
            'Accept-Language': 'zh-CN,zh;q=0.9'
        }
    });
    if (!response || !response.ok) {
        return null;
    }
    var text = response.text('utf-8');
    if (!text) {
        return null;
    }
    return JSON.parse(String(text));
}

// Thử lại 1 lần nếu request bị timeout hoặc lỗi mạng nhất thời.
function getJson(path) {
    try {
        var j = fetchJsonOnce(path);
        if (j) {
            return j;
        }
    } catch (e) {
    }
    try {
        return fetchJsonOnce(path);
    } catch (e) {
        return null;
    }
}

function extractBookNo(url) {
    if (!url) {
        return null;
    }
    var m = String(url).match(/\/books\/(\d+)/);
    return m ? m[1] : null;
}

function extractChapterNo(url) {
    if (!url) {
        return null;
    }
    var m = String(url).match(/\/read\/(\d+)/);
    return m ? m[1] : null;
}

// Đổi URL công khai (/books/<book_no> hoặc /read/<chapter_no>) sang internal book_id
// để gọi /api/v1/books/<id> và /api/v1/books/<id>/chapters.
function resolveBookId(url) {
    var bookNo = extractBookNo(url);
    if (bookNo) {
        var res = getJson('/api/v1/books/by-no/' + bookNo);
        if (res && res.data && res.data.id) {
            return res.data.id;
        }
        return null;
    }
    var chapNo = extractChapterNo(url);
    if (chapNo) {
        var ch = getJson('/api/v1/chapters/' + chapNo);
        if (ch && ch.data && ch.data.chapter && ch.data.chapter.book_id) {
            return ch.data.chapter.book_id;
        }
    }
    return null;
}

// Truyện import thường để author.pen_name = "搬运机器人" và lưu tác giả thật ở original_author.
function bookAuthor(b) {
    if (!b) {
        return '';
    }
    if (b.original_author && String(b.original_author).trim()) {
        return String(b.original_author).trim();
    }
    if (b.author && b.author.pen_name && String(b.author.pen_name).trim()) {
        return String(b.author.pen_name).trim();
    }
    if (b.author_name && String(b.author_name).trim()) {
        return String(b.author_name).trim();
    }
    return '';
}

function formatWords(n) {
    var num = parseInt(n, 10);
    if (isNaN(num) || num <= 0) {
        return '';
    }
    if (num >= 10000) {
        return (Math.round(num / 1000) / 10) + '万字';
    }
    return num + '字';
}

function formatCount(n) {
    var num = parseInt(n, 10);
    if (isNaN(num) || num < 0) {
        return '';
    }
    if (num >= 10000) {
        return (Math.round(num / 1000) / 10) + '万';
    }
    return String(num);
}

function formatDate(iso) {
    if (!iso) {
        return '';
    }
    var m = String(iso).match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : String(iso);
}

function mapBook(b) {
    if (!b || !b.book_no || !b.title) {
        return null;
    }
    var bits = [];
    if (b.chapter_count > 0) {
        bits.push(b.chapter_count + ' chương');
    }
    var words = formatWords(b.word_count);
    if (words) {
        bits.push(words);
    }
    var author = bookAuthor(b);
    if (author) {
        if (author.length > 14) {
            author = author.substring(0, 14) + '…';
        }
        bits.push(author);
    }
    if (b.status === 'completed' || b.is_finished === true) {
        bits.push('Hoàn tất');
    } else if (b.category && b.category.name) {
        bits.push(b.category.name);
    }

    return {
        name: String(b.title).trim(),
        link: BASE_URL + '/books/' + b.book_no,
        host: BASE_URL,
        cover: coverUrl(b.cover_url, 256),
        description: bits.join(' · ')
    };
}

// Lọc watermark ký tự zero-width (U+200B..U+200F, U+202A..U+202E, U+2060..U+206F, U+FEFF)
function stripWatermark(s) {
    if (!s) {
        return '';
    }
    return String(s).replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '');
}

function escapeHtml(s) {
    if (!s) {
        return '';
    }
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function decodeHtmlEntities(s) {
    if (!s) {
        return '';
    }
    var map = {
        'amp': '&',
        'lt': '<',
        'gt': '>',
        'quot': '"',
        'apos': "'",
        'nbsp': ' ',
        'mdash': '—',
        'ndash': '–',
        'hellip': '…',
        'ldquo': '“',
        'rdquo': '”',
        'lsquo': '‘',
        'rsquo': '’',
        'middot': '·'
    };
    return String(s).replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, function(full, code) {
        if (code.charAt(0) === '#') {
            var num = (code.charAt(1) === 'x' || code.charAt(1) === 'X')
                ? parseInt(code.substring(2), 16)
                : parseInt(code.substring(1), 10);
            if (!isNaN(num) && num > 0) {
                if (num <= 0xFFFF) {
                    return String.fromCharCode(num);
                }
                if (num <= 0x10FFFF) {
                    var cp = num - 0x10000;
                    return String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF));
                }
            }
            return full;
        }
        var lower = code.toLowerCase();
        return map.hasOwnProperty(lower) ? map[lower] : full;
    });
}

// Tách nội dung thành danh sách đoạn văn sạch.
// AliceSW trả hai dạng content tuỳ truyện:
//   - Truyện cũ: văn bản thuần ngăn cách bằng \n.
//   - Truyện mới/import: HTML (<p>...</p>, <br>, <p></p>, entity &gt;/&nbsp;...) không có \n.
function extractParagraphs(raw) {
    var text = stripWatermark(raw || '');
    if (!text) {
        return [];
    }

    if (/<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:\s+[^<>]*)?\/?>/.test(text)) {
        text = text
            .replace(/<!--[\s\S]*?-->/g, '')
            .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<\/?(?:p|div|h[1-6]|li|blockquote|section|article|tr|hr)\b[^>]*>/gi, '\n')
            .replace(/<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:\s+[^<>]*)?\/?>/g, '');
        text = decodeHtmlEntities(text);
    } else if (/&(?:#x[0-9a-fA-F]+|#\d+|nbsp|lt|gt|amp|quot|apos);/i.test(text)) {
        text = decodeHtmlEntities(text);
    }

    var lines = text.split(/\r?\n/);
    var parts = [];
    for (var i = 0; i < lines.length; i++) {
        var line = lines[i].replace(/^[\s\u3000\u00A0]+|[\s\u3000\u00A0]+$/g, '');
        if (line.length > 0) {
            parts.push(line);
        }
    }
    return parts;
}

// Đọc tuỳ chọn MERGE_TTS từ plugin.json.config (vBook tiêm thành const).
function mergeMin() {
    var raw = '';
    try {
        raw = MERGE_TTS;
    } catch (e) {
        raw = '';
    }
    var m = raw ? String(raw).match(/(\d+)/) : null;
    return m ? parseInt(m[1], 10) : 0;
}
