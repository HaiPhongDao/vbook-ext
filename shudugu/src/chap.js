load('config.js');

// Noi dung chuong.
//
// === DOI CACH LAY 2026-10-08 (cung dot doi domain sang suduguu.com) ===
//
// TRANG 1 van nam trong HTML tai /<bid>/<chapid>.html, trong <div class="con">.
//
// TU TRANG 2 TRO DI site KHONG con de trong HTML nua ma NAP BANG JAVASCRIPT.
// URL cu /<bid>/<chapid>-<n>.html van ton tai va van tra HTTP 200, nhung div.con
// RONG - fetch tinh (khong chay JS) chi thay vo. Do la ly do chuong bong nhien
// chi con ~30% so chu.
//
// Endpoint that, tim duoc bang cach doc nhat ky mang khi trinh duyet render:
//     /i/a.aspx?id=<chapid>&p=<n>&bid=<bid>
// Goi thang duoc tu HTTP client thuong, KHONG can Referer, khong can cookie.
//
// Do tren chuong 51/3194: trang1=2288 + p2=1692 + p3=1548 + p4=2092 = 7620 chu,
// khop voi 7618 do duoc hoi thang 9 khi site con de noi dung trong HTML.
//
// p vuot qua so trang that tra ve RONG -> dieu kien dung sach, khong can doan.
//
// BAI HOC: trang tra HTTP 200 va co du the <div class="con"> van co the rong ruot.
// Phai dem SO CHU, dung tin ma trang thai hay su ton tai cua the.
let CONTENT_SELECTOR = 'div.con';
let AJAX_PATH = '/i/a.aspx';
let MAX_PAGES = 20;

// Tai mot trang, thu lai MOT lan neu hong. vBook chi hien duoc Response.error khi
// script CHAY XONG; neu script vang hoac het gio thi app nuot loi va chi hien
// "Khong the tai noi dung.".
function fetchPage(path) {
    try {
        let doc = getDoc(path);
        if (doc) {
            return doc;
        }
    } catch (e) {
    }
    try {
        return getDoc(path);
    } catch (e) {
        return null;
    }
}

// Bo duoi '-<n>' neu vBook dua vao URL cua mot trang con.
function basePage(url) {
    return String(url).replace(/-\d+\.html$/, '.html');
}

// /<bid>/<chapid>.html -> {bid, chapid}
function idsFrom(url) {
    let m = String(url).match(/\/(\d+)\/(\d+)(?:-\d+)?\.html/);
    return m ? {bid: m[1], chap: m[2]} : null;
}

// Dong rac hay bi chen giua van ban: ten site, loi keu doc tiep, dieu huong.
function isJunk(t) {
    if (!t || t.length === 0) {
        return true;
    }
    if (/速读谷|suduguu|shudugu|sudugu/i.test(t)) {
        return true;
    }
    if (/^(上一章|下一章|上一页|下一页|目录|加入书签|推荐本书|返回目录)$/.test(t)) {
        return true;
    }
    if (/^[\s　.。·…—\-_*]+$/.test(t)) {
        return true;
    }
    return false;
}

// Gop doan ngan thanh khoi dai cho TTS. Mac dinh TAT.
// Khi bat, noi bang <br> chu khong phai dau cach, de van con cach dong khi doc mat.
function merge(parts, min) {
    if (min <= 0) {
        return parts;
    }
    let out = [];
    let buf = '';
    for (let i = 0; i < parts.length; i++) {
        buf = buf.length === 0 ? parts[i] : buf + '<br>' + parts[i];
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

// Lay doan tu mot tai lieu. `scoped` = true thi tim trong div.con (trang 1),
// false thi lay thang moi the <p> (manh HTML tra ve tu a.aspx khong co div.con).
function grabParts(doc, scoped) {
    let parts = [];
    let box = doc;

    if (scoped) {
        let sel = doc.select(CONTENT_SELECTOR);
        if (sel.size() === 0) {
            return parts;
        }
        box = sel;
    }

    box.select('p').forEach(p => {
        let t = p.text();
        t = t ? t.trim() : '';
        if (!isJunk(t)) {
            parts.push(t);
        }
    });

    return parts;
}

function execute(url) {
    let ids = idsFrom(url);
    if (!ids) {
        return Response.error('[chap] Không tách được ID từ: ' + url);
    }

    let all = [];
    let pages = 0;

    // --- Trang 1: lay tu HTML ---
    let doc = fetchPage(basePage(url));
    if (!doc) {
        return Response.error('[chap] Không tải được chương: ' + abs(basePage(url)));
    }
    try {
        all = grabParts(doc, true);
    } catch (e) {
        return Response.error('[chap] Lỗi khi đọc trang 1: ' + e);
    }
    pages = 1;

    // --- Trang 2 tro di: lay qua a.aspx ---
    for (let p = 2; p <= MAX_PAGES; p++) {
        let path = AJAX_PATH + '?id=' + ids.chap + '&p=' + p + '&bid=' + ids.bid;

        let d = fetchPage(path);
        if (!d) {
            console.log('[chap] không tải được ' + path + ', dừng ở ' + all.length + ' đoạn');
            break;
        }

        let got = [];
        try {
            got = grabParts(d, false);
        } catch (e) {
            console.log('[chap] lỗi khi đọc ' + path + ': ' + e);
            break;
        }

        // Trang vuot qua so trang that tra ve rong -> het chuong
        if (got.length === 0) {
            break;
        }

        for (let i = 0; i < got.length; i++) {
            all.push(got[i]);
        }
        pages++;
    }

    if (all.length === 0) {
        return Response.error('[chap] Không lấy được nội dung: ' + abs(basePage(url)));
    }

    let min = mergeMin();
    let blocks = merge(all, min);
    console.log('[chap] ' + all.length + ' đoạn / ' + pages + ' trang -> ' + blocks.length
        + ' khối' + (min > 0 ? ' (gộp >=' + min + ')' : ''));

    let html = '';
    for (let i = 0; i < blocks.length; i++) {
        html = html + '<p>' + blocks[i] + '</p>';
    }

    return Response.success(html);
}
