load('config.js');

function execute() {
    return Response.success([
        { title: 'Mới cập nhật', input: '/api/v1/books?sort_by=last_chapter_at', script: 'list.js' },
        { title: 'Đọc nhiều',    input: '/api/v1/books?sort_by=view_count',      script: 'list.js' },
        { title: 'Yêu thích',    input: '/api/v1/books?sort_by=favorite_count',  script: 'list.js' },
        { title: 'Hoàn tất',     input: '/api/v1/books?status=completed&sort_by=last_chapter_at', script: 'list.js' },
        { title: 'Truyện dài',   input: '/api/v1/books?sort_by=word_count',      script: 'list.js' },
        { title: 'Mới đăng',     input: '/api/v1/books?sort_by=created_at',      script: 'list.js' }
    ]);
}
