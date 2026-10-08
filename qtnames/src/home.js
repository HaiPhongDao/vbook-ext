load('config.js');

// Chi vai tab de tim truyen. Ext nay khong dung de doc, nen khong can day du
// the loai nhu ext shudugu.
function execute() {
    return Response.success([
        {title: "Mới cập nhật",  input: "/zuixin/",  script: "list.js"},
        {title: "Bảng xếp hạng", input: "/paihang/", script: "list.js"},
        {title: "Trang chủ",     input: "/",         script: "list.js"}
    ]);
}
