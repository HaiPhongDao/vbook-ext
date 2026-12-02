load('config.js');

function viCategory(zh) {
    var map = {
        '都市': 'Đô thị',
        '乱伦': 'Loạn luân',
        '校园': 'Học đường',
        '玄幻': 'Huyền huyễn',
        '乡村': 'Nông thôn',
        '武侠': 'Võ hiệp',
        '系统': 'Hệ thống',
        '穿越': 'Xuyên không',
        '科幻': 'Khoa huyễn',
        '同人': 'Đồng nhân',
        '奇幻': 'Kỳ huyễn',
        '明星': 'Minh tinh',
        '百合': 'Bách hợp',
        '重口': 'Nặng đô',
        '反差': 'Phản sai',
        '纯爱': 'Thuần ái',
        '萝莉': 'Loli',
        '伪娘': 'Ngụy nương',
        '凌辱': 'Lăng nhục',
        '媚黑': 'Mị hắc',
        'NTR': 'NTR',
        '熟女': 'Thục nữ',
        '言情': 'Ngôn tình',
        '调教': 'Điều giáo',
        '耽美': 'Đam mỹ',
        '堕落': 'Đọa lạc',
        '经典': 'Kinh điển',
        '其他': 'Khác'
    };
    return map[zh] ? (map[zh] + ' (' + zh + ')') : zh;
}

function execute() {
    var res = getJson('/api/v1/categories');
    if (!res || !res.data || !res.data.length) {
        return Response.error('[genre] Không tải được danh sách thể loại từ AliceSW.');
    }

    var out = [];
    for (var i = 0; i < res.data.length; i++) {
        var c = res.data[i];
        if (!c || !c.id || !c.name || c.is_active === false) {
            continue;
        }
        out.push({
            title: viCategory(String(c.name).trim()),
            input: '/api/v1/books?category_id=' + c.id + '&sort_by=last_chapter_at',
            script: 'list.js'
        });
    }

    if (out.length === 0) {
        return Response.error('[genre] Danh sách thể loại trống.');
    }
    return Response.success(out);
}
