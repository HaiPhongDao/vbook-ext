load('config.js');

// Endpoint that la /i/sor.aspx?key= (form o /i/so.aspx tro toi 'sor.aspx' bang
// duong dan tuong doi). Canh bao: /search/?q= va /s/?q= tra HTTP 200 nhung noi
// dung la TRANG CHU - trong nhu tim kiem hong chu khong phai duong dan sai.
function execute(key, page) {
    if (!key || String(key).trim().length === 0) {
        return Response.error('[qt] Chưa nhập từ khoá.');
    }

    let doc = getDoc('/i/sor.aspx?key=' + encodeURIComponent(key));
    if (!doc) {
        return Response.error('[qt] Không gọi được endpoint tìm kiếm.');
    }

    return Response.success(parseList(doc));
}
