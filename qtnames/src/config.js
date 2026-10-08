// Dung chung cho moi script. Selector lay tu vbook-shudugu (da kiem chung ky).
let BASE_URL = 'https://www.suduguu.com';

let UA = 'Mozilla/5.0 (Linux; Android 14; Poco X7 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36';

// Khong dat timeout thi mot request treo se treo ca script cho toi khi vBook giet
// no, va luc do app chi hien thong bao mac dinh chu khong hien duoc Response.error.
let TIMEOUT = 10000;

function abs(url) {
    if (!url) {
        return BASE_URL;
    }
    if (url.indexOf('http') !== 0) {
        return BASE_URL + (url.charAt(0) === '/' ? url : '/' + url);
    }
    return url.replace(/^https?:\/\/[^\/]+/i, BASE_URL);
}

function absImg(url) {
    if (!url) {
        return '';
    }
    if (url.indexOf('//') === 0) {
        return 'https:' + url;
    }
    if (url.indexOf('http') === 0) {
        return url;
    }
    return BASE_URL + (url.charAt(0) === '/' ? url : '/' + url);
}

function getDoc(url) {
    let response = fetch(abs(url), {
        method: 'GET',
        timeout: TIMEOUT,
        headers: {
            'User-Agent': UA,
            'Referer': BASE_URL + '/'
        }
    });
    if (!response || !response.ok) {
        return null;
    }
    let text = response.text('utf-8');
    if (!text) {
        return null;
    }
    return Html.parse(text);
}

function bookId(url) {
    if (!url) {
        return null;
    }
    let m = url.match(/\/(\d+)(?:\/|$)/);
    return m ? m[1] : null;
}

// vBook cat dau '/' cuoi truoc khi goi execute(url); site nay bat buoc phai co.
function bookUrl(id) {
    return '/' + id + '/';
}

function stripLabel(t) {
    if (!t) {
        return '';
    }
    return t.replace(/^\s*(作者|状态|分类)\s*[：:]\s*/, '').trim();
}

// Elements.text() cua jsoup NOI text cua MOI phan tu khop -> khong dung de lay
// "cai dau tien". Elements.first() thi tra null khi rong, goi .text() la van.
function firstText(el, selector) {
    let out = '';
    el.select(selector).forEach(x => {
        if (out) {
            return;
        }
        let t = x.text();
        if (t && t.trim().length > 0) {
            out = t.trim();
        }
    });
    return out;
}

function parseList(doc) {
    let books = [];
    let seen = {};

    doc.select('div.item').forEach(e => {
        let link = '';
        let name = '';

        e.select('.itemtxt a').forEach(a => {
            if (link) {
                return;
            }
            let href = a.attr('href');
            if (href && /^\/\d+\/$/.test(href)) {
                let t = a.text();
                if (t && t.trim().length > 0) {
                    link = href;
                    name = t.trim();
                }
            }
        });

        if (!link) {
            return;
        }
        let m = link.match(/^\/(\d+)\/$/);
        if (!m || seen[m[1]]) {
            return;
        }
        seen[m[1]] = true;

        // Tac gia nam trong <p> bat dau bang '作者：'. Khong chon theo href:
        // tren trang duyet link tac gia tro ve chinh truyen, khong tro /zuozhe/.
        let author = '';
        e.select('.itemtxt p').forEach(p => {
            if (author) {
                return;
            }
            let t = p.text();
            if (t && /^\s*作者\s*[：:]/.test(t)) {
                author = stripLabel(t.trim());
            }
        });

        books.push({
            name: name,
            link: BASE_URL + link,
            host: BASE_URL,
            cover: absImg(e.select('img').attr('src')),
            description: author
        });
    });

    return books;
}
