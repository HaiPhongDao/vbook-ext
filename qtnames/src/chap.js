load('config.js');

// BO QUET TEN RIENG
//
// === Cach phat hien ===
// Dua tren hanh vi that cua Qt.translate (da do 2026-09-06):
//
//   '张三笑了'    ten CO trong tu dien -> 张三 gop thanh MOT doan srcLen=2
//   '毛晓琴笑了'  ten KHONG co         -> 毛 / 晓 / 琴 tach thanh BA doan srcLen=1
//
// => Chuoi cac doan srcLen=1 lien tiep chinh la cho tu dien bi vo, tuc ung vien
//    ten rieng chua co. Day la ly do '毛晓琴' ra 'cong long hieu dan'.
//
// KHONG dung `type`: tai lieu ghi 1=Name nhung do that thi '笑了' cung type=1
// con '张三' lai type=2. KHONG dung `ner` (tra chuoi rong) hay `person_name`
// (khong tac dung). Ca ba deu da kiem tren may that.
//
// === Vi sao lay text tu file TXT chu khong cao tung chuong ===
// Ban dau quet bang cach tai trang 1 cua tung chuong: N chuong = N+1 request.
// Ban do BI CHAN IP ngay lan chay thu dau tien (302 -> google.com). Site nay
// phat rat nang khi ban lien tiep - dieu chinh NOTES cua ext shudugu da ghi ro
// ma toi van thiet ke sai.
//
// Site co san chuc nang tai TXT: /txt/?id=<id>&p=1 tra ve 500 chuong trong
// MOT request. Vua an toan hon vua nhieu du lieu hon -> tan suat chinh xac hon.

let CHUNK = 4000;      // Qt.translate tung khoi, khong nem ca MB vao mot lan
let MAX_OUT = 150;

// NGUONG TAN SUAT PHAI TI LE VOI LUONG VAN BAN.
//
// Nguong 2 o ban dau sinh ra tu mau 5 chuong (~30 KB). Ban nay quet toi 800 KB
// - gap ~25 lan - nen manh vo ngau nhien cung du dat 2 lan, danh sach se ngap rac.
//
// Dat theo TY LE: it nhat mot lan moi 40 KB, khong duoi 3.
//   100 KB -> 3      300 KB -> 8      800 KB -> 20
//
// Con so 40 la uoc luong, CHUA do tren du lieu that (luc viet dang bi chan IP).
// Neu thay con nhieu rac thi nang len, thay mat ten that thi ha xuong - dung o
// cai dat cua extension, khong can sua code.
function autoThreshold(bytes) {
    let kb = bytes / 1024;
    let n = Math.round(kb / 40);
    return n < 3 ? 3 : n;
}

// HIT_THRESHOLD duoc vBook tiem thanh const tu plugin.json.config.
// Tuyet doi khong duoc `let HIT_THRESHOLD` o bat cu dau.
function minHits(bytes) {
    let raw = '';
    try {
        raw = HIT_THRESHOLD;
    } catch (e) {
        raw = '';
    }
    let n = parseInt(raw, 10);
    if (!isNaN(n) && n > 0) {
        return n;
    }
    return autoThreshold(bytes);
}

// Hu tu / dai tu tan suat cao. Chung khong bao gio la mot phan cua ten rieng
// nhung rat hay bi dinh vao dau hoac duoi chuoi bi vo.
//
// Do that khi CHUA cat: '了萧诺' va '萧诺' bi dem thanh hai muc du la cung mot
// ten, con '宗的' / '金塔的' / '宗给' deu la rac. Cat xong: 7 ung vien -> 4, sach.
//
// Giu o muc THAN TRONG. Dung them nhung chu hay nam trong ten tu tien nhu
// 无 (无极), 天 (天道), 道, 极 - them vao la an mat ten that.
// Bo sung sau lan quet that dau tien tren 100 KB (32 muc giu lai, 4 la rac):
//   比李隆 -> dinh 比, cat xong lo ra ten that 李隆
//   几位 / 各大 -> thuan ngu phap, cat xong bien mat
//
// CO Y KHONG them 令: 令狐 la mot HO KEP co that. Them vao thi 令狐冲 bi cat
// thanh 狐冲. Cai gia phai tra la '令萧诺' ×4 con sot, nhung so do o muc nhieu
// nen khong dang ke - trong khi an mat mot ho that thi khong sua duoc.
let STOP = '的了着地得把被给对从向和与跟在就也都而又却才还再只但所之者及或以是我你妳他她它祂们这那此其有不没很太更最将已便让使为比几位各';

function trimStop(s) {
    let changed = true;
    while (changed && s.length > 0) {
        changed = false;
        if (STOP.indexOf(s.charAt(0)) !== -1) {
            s = s.substring(1);
            changed = true;
        }
        if (s.length > 0 && STOP.indexOf(s.charAt(s.length - 1)) !== -1) {
            s = s.substring(0, s.length - 1);
            changed = true;
        }
    }
    return s;
}

// Doan xen giua cac doan thuc co srcLen=0 (dau cach app chen vao ban dich).
// Phai BO QUA chung ma khong cat chuoi dang gom, neu khong thi khong bao gio
// gom duoc chuoi nao dai hon 1 chu.
function scanText(text, tally) {
    let r;
    try {
        r = Qt.translate(text, 'vp');
    } catch (e) {
        return;
    }
    if (!r || !r.segments) {
        return;
    }

    let segs = r.segments;
    let run = '';

    function flush() {
        // Cat hu tu TRUOC khi do do dai, neu khong '了萧诺' va '萧诺' thanh hai muc.
        let w = trimStop(run);
        run = '';

        // 2-4 chu la kich thuoc ten nguoi / the luc / chieu thuc thong thuong.
        // 1 chu khong du tin; tren 4 chu thuong la ca cum vo chu khong phai ten.
        if (w.length >= 2 && w.length <= 4 && /^[一-鿿]+$/.test(w)) {
            tally[w] = (tally[w] || 0) + 1;
        }
    }

    for (let i = 0; i < segs.length; i++) {
        let s = segs[i];
        if (s.srcLen === 0) {
            continue;
        }
        if (s.srcLen === 1) {
            run = run + text.substr(s.srcStart, 1);
        } else {
            flush();
        }
    }
    flush();
}

function titleCase(s) {
    if (!s) {
        return '';
    }
    let parts = s.trim().split(/\s+/);
    let out = [];
    for (let i = 0; i < parts.length; i++) {
        if (parts[i].length > 0) {
            out.push(parts[i].charAt(0).toUpperCase() + parts[i].substring(1));
        }
    }
    return out.join(' ');
}

function hanViet(s) {
    try {
        let r = Qt.translate(s, 'hv');
        if (r && r.translateText) {
            return titleCase(r.translateText);
        }
    } catch (e) {
    }
    return '';
}

// Tai file TXT san co cua site - 500 chuong trong MOT request.
function fetchBookText(id) {
    let response = fetch(BASE_URL + '/txt/?id=' + id + '&p=1', {
        method: 'GET',
        timeout: 30000,
        headers: {
            'User-Agent': UA,
            'Referer': BASE_URL + '/' + id + '/txt.html'
        }
    });
    if (!response || !response.ok) {
        return '';
    }
    let t = response.text('utf-8');
    return t ? t : '';
}

// Tach dong khong dung regex: viet '\r?\n' qua nhieu lop escape da mot lan
// lam vo file (ky tu xuong dong that bi chen vao giua regex). Dung chuoi cho chac;
// dau \r con lai o cuoi dong se bi trim() o duoi don di.
function chr10() {
    return String.fromCharCode(10);
}

function execute(url) {
    // URL gia do toc.js sinh ra:
    //   /<id>/qtscan-<so KB>.html  -> ext tu do ten, tra bang ket qua
    //   /<id>/qtraw-<so KB>.html   -> tra VAN BAN THO de dung NER cua chinh vBook
    let m = String(url).match(/\/(\d+)\/qt(scan|raw)-(\d+)\.html/);
    if (!m) {
        return Response.error('[qt] Không phải mục quét: ' + url);
    }
    let id = m[1];
    let mode = m[2];
    let limitKb = parseInt(m[3], 10);
    let limit = limitKb * 1024;

    let text = fetchBookText(id);
    if (text.length === 0) {
        return Response.error('[qt] Không tải được file TXT của truyện. '
            + 'Có thể IP đang bị chặn tạm thời — đợi 10-15 phút rồi thử lại.');
    }

    if (text.length > limit) {
        text = text.substring(0, limit);
    }

    // --- Che do van ban tho: tra thang cho NER cua app ---
    if (mode === 'raw') {
        let lines = text.split(chr10());
        let body = '';
        let kept = 0;
        for (let i = 0; i < lines.length; i++) {
            let t = lines[i].trim();
            if (t.length === 0) {
                continue;
            }
            body = body + '<p>' + t + '</p>';
            kept++;
        }
        console.log('[qt] van ban tho ' + Math.round(text.length / 1024) + ' KB, '
            + kept + ' dòng — 1 request');
        return Response.success(
            '<p><b>Văn bản thô — ' + Math.round(text.length / 1024) + ' KB</b></p>'
            + '<p>Chạy chức năng phân tích NER của vBook trên trang này. '
            + 'Lấy từ file TXT của site nên không cần tải về máy.</p>'
            + body);
    }

    let tally = {};
    let chunks = 0;
    for (let i = 0; i < text.length; i += CHUNK) {
        scanText(text.substring(i, i + CHUNK), tally);
        chunks++;
    }

    let list = [];
    for (let k in tally) {
        list.push({w: k, n: tally[k]});
    }
    list.sort(function (a, b) {
        return b.n - a.n;
    });

    let need = minHits(text.length);
    let keep = [];
    for (let i = 0; i < list.length && keep.length < MAX_OUT; i++) {
        if (list[i].n >= need) {
            keep.push(list[i]);
        }
    }

    let kb = Math.round(text.length / 1024);
    console.log('[qt] ' + kb + ' KB, ' + chunks + ' khối, ' + list.length + ' chuỗi, '
        + 'ngưỡng >=' + need + ', giữ ' + keep.length + ' — 1 request');

    let head = '<p><b>Dò tên riêng — ' + kb + ' KB văn bản</b></p>'
        + '<p>Lấy từ file TXT sẵn có của site, chỉ tốn <b>1 request</b>. '
        + 'Đây là các chuỗi bị từ điển tách rời, tức nhiều khả năng là tên chưa có.</p>'
        + '<p>Tìm được ' + list.length + ' chuỗi, giữ lại ' + keep.length
        + ' mục đạt <b>ngưỡng ≥' + need + ' lần</b>. '
        + 'Ngưỡng tự đặt theo lượng văn bản; đổi được trong cài đặt extension. '
        + 'Còn nhiều rác thì nâng lên, mất tên thật thì hạ xuống.</p>';

    if (keep.length === 0) {
        return Response.success(head + '<p>Không tìm thấy ứng viên nào. '
            + 'Từ điển của bạn có thể đã đủ cho truyện này.</p>');
    }

    let paste = '';
    let freq = '';
    for (let i = 0; i < keep.length; i++) {
        let hv = hanViet(keep[i].w);
        paste = paste + keep[i].w + '=' + (hv ? hv : keep[i].w) + '<br>';
        freq = freq + keep[i].w + '  ×' + keep[i].n + '<br>';
    }

    return Response.success(head
        + '<p><b>DÁN VÀO TỪ ĐIỂN RIÊNG</b> (' + keep.length + ' mục)</p>'
        + '<p>' + paste + '</p>'
        + '<p><b>TẦN SUẤT</b></p>'
        + '<p>' + freq + '</p>');
}
