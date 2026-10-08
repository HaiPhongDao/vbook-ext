load('config.js');

// Khong tra ve chuong that. Tra ve cac MUC QUET - mo mot muc la chay bo do ten.
// URL gia dang /<id>/qtscan-<so KB>.html, chi chap.js cua ext nay hieu.
//
// MOI MUC CHI TON 1 REQUEST. Van ban lay tu file TXT san co cua site
// (/txt/?id=<id>&p=1 - 500 chuong mot file), khong cao tung chuong nua.
//
// Ban dau thiet ke cao tung chuong: N chuong = N+1 request, va lan chay thu dau
// tien da lam bi chan IP ngay. Con so trong ten muc gio la LUONG VAN BAN quet,
// khong phai so request.
let SIZES = [100, 300, 800];

function label(kb) {
    if (kb <= 100) {
        return 'nhanh';
    }
    if (kb <= 300) {
        return 'vừa';
    }
    return 'sâu';
}

function execute(url) {
    let id = bookId(url);
    if (!id) {
        return Response.error('[qt] Không tách được ID từ: ' + url);
    }

    let out = [];

    // Nhom 1: ext tu do ten, tra ve bang ket qua.
    for (let i = 0; i < SIZES.length; i++) {
        let kb = SIZES[i];
        out.push({
            name: 'Dò tên — ' + label(kb) + ' (' + kb + ' KB, 1 request)',
            url: BASE_URL + '/' + id + '/qtscan-' + kb + '.html',
            host: BASE_URL
        });
    }

    // Nhom 2: tra ve VAN BAN THO de dung chuc nang phan tich NER cua chinh vBook.
    //
    // Ly do ton tai: NER cua app nhan ten tot hon cach do 'srcLen' cua ext, nhung
    // no chi quet duoc phan da nap san. Mo mot muc o day la nap mot cuc van ban
    // lon vao trinh doc, roi bam NER cua app len do - khoi phai tai file TXT ve
    // may rot nhap vao thu cong.
    //
    // KHONG co API NER nao cho script (da quet toan bo global: Qt chi co translate,
    // va tham so ner lam translate tra ve chuoi rong voi moi gia tri). Nen day la
    // duong duy nhat de cho NER an nhieu chu hon.
    for (let i = 0; i < SIZES.length; i++) {
        let kb = SIZES[i];
        out.push({
            name: 'Văn bản thô cho NER — ' + kb + ' KB (1 request)',
            url: BASE_URL + '/' + id + '/qtraw-' + kb + '.html',
            host: BASE_URL
        });
    }

    return Response.success(out);
}
