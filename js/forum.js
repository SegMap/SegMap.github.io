window.addEventListener('DOMContentLoaded', () => {
    let posts = [];
    let selectedCategory = 'all';
    let searchTerm = '';
    let editingPostId = null;
    let editingCommentId = null;

    async function loadPosts() {
        const storedPosts = localStorage.getItem('segmap-forum-posts');
        if (storedPosts) {
            posts = JSON.parse(storedPosts);
        }
        renderPosts();
    }

    function savePosts() {
        localStorage.setItem('segmap-forum-posts', JSON.stringify(posts));
    }

    function createPost() {
        const author = document.getElementById('authorInput').value.trim();
        const title = document.getElementById('titleInput').value.trim();
        const content = document.getElementById('contentInput').value.trim();
        const category = document.getElementById('categorySelect').value;

        if (!author || !title || !content) {
            alert('Por favor completa todos los campos');
            return;
        }

        const newPost = {
            id: `post_${Date.now()}`,
            author,
            title,
            content,
            category,
            timestamp: Date.now(),
            likes: [],
            comments: [],
            edited: false
        };

        posts.unshift(newPost);
        savePosts();
        renderPosts();

        document.getElementById('authorInput').value = '';
        document.getElementById('titleInput').value = '';
        document.getElementById('contentInput').value = '';
        document.getElementById('categorySelect').value = 'robo';
    }

    function updatePost(postId) {
        const titleInput = document.getElementById(`edit-title-${postId}`);
        const contentInput = document.getElementById(`edit-content-${postId}`);

        if (!titleInput || !contentInput) return;

        const newTitle = titleInput.value.trim();
        const newContent = contentInput.value.trim();

        if (!newTitle || !newContent) {
            alert('El título y contenido no pueden estar vacíos');
            return;
        }

        const postIndex = posts.findIndex(p => p.id === postId);
        if (postIndex !== -1) {
            posts[postIndex].title = newTitle;
            posts[postIndex].content = newContent;
            posts[postIndex].edited = true;
            savePosts();
            editingPostId = null;
            renderPosts();
        }
    }

    function deletePost(postId) {
        if (confirm('¿Estás seguro de eliminar este post?')) {
            posts = posts.filter(p => p.id !== postId);
            savePosts();
            renderPosts();
        }
    }

    function toggleLike(postId, userId) {
        const post = posts.find(p => p.id === postId);
        if (!post) return;

        if (!post.likes) post.likes = [];

        const index = post.likes.indexOf(userId);
        if (index > -1) {
            post.likes.splice(index, 1);
        } else {
            post.likes.push(userId);
        }

        savePosts();
        renderPosts();
    }

    function addComment(postId) {
        const authorInput = document.getElementById(`comment-author-${postId}`);
        const contentInput = document.getElementById(`comment-content-${postId}`);

        if (!authorInput || !contentInput) return;

        const author = authorInput.value.trim();
        const content = contentInput.value.trim();

        if (!author || !content) {
            alert('Por favor completa tu nombre y comentario');
            return;
        }

        const post = posts.find(p => p.id === postId);
        if (!post) return;

        const newComment = {
            id: `comment_${Date.now()}`,
            author,
            content,
            timestamp: Date.now(),
            likes: []
        };

        if (!post.comments) post.comments = [];
        post.comments.push(newComment);

        savePosts();
        renderPosts();
    }

    function deleteComment(postId, commentId) {
        if (confirm('¿Estás seguro de eliminar este comentario?')) {
            const post = posts.find(p => p.id === postId);
            if (post) {
                post.comments = post.comments.filter(c => c.id !== commentId);
                savePosts();
                renderPosts();
            }
        }
    }

    function toggleCommentLike(postId, commentId, userId) {
        const post = posts.find(p => p.id === postId);
        if (!post) return;

        const comment = post.comments.find(c => c.id === commentId);
        if (!comment) return;

        if (!comment.likes) comment.likes = [];

        const index = comment.likes.indexOf(userId);
        if (index > -1) {
            comment.likes.splice(index, 1);
        } else {
            comment.likes.push(userId);
        }

        savePosts();
        renderPosts();
    }

    function formatTime(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Ahora mismo';
        if (minutes < 60) return `Hace ${minutes} min`;
        if (hours < 24) return `Hace ${hours} h`;
        return `Hace ${days} días`;
    }

    function renderPosts() {
        const container = document.getElementById('postsContainer');
        
        const filteredPosts = posts.filter(post => {
            const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;
            const matchesSearch = 
                post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                post.author.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesCategory && matchesSearch;
        });

        if (filteredPosts.length === 0) {
            container.innerHTML = '<div class="empty-state">No se encontraron resultados</div>';
            return;
        }

        container.innerHTML = filteredPosts.map(post => {
            const userLiked = post.likes && post.likes.includes(post.author);
            const categoryNames = {
                robo: 'Robo',
                inseguridad: 'Inseguridad',
                actividad_sospechosa: 'Actividad Sospechosa',
                otro: 'Otro'
            };

            return `
                <div class="post-card">
                    <div class="post-header">
                        <div class="post-title-area">
                            ${editingPostId === post.id ? `
                                <div class="edit-form">
                                    <input type="text" id="edit-title-${post.id}" value="${post.title}">
                                    <textarea id="edit-content-${post.id}">${post.content}</textarea>
                                    <div class="edit-actions">
                                        <button class="save-btn" onclick="updatePost('${post.id}')">Guardar</button>
                                        <button class="cancel-btn" onclick="editingPostId = null; renderPosts()">Cancelar</button>
                                    </div>
                                </div>
                            ` : `
                                <h3 class="post-title">${post.title} ${post.edited ? '<span style="color:#9ca3af;font-size:0.8rem;font-weight:normal">(editado)</span>' : ''}</h3>
                                <span class="post-category cat-${post.category}">🏷️ ${categoryNames[post.category]}</span>
                            `}
                        </div>
                        ${editingPostId !== post.id ? `
                            <div class="post-actions">
                                <button class="action-btn edit-btn" onclick="editingPostId = '${post.id}'; renderPosts()">✏️</button>
                                <button class="action-btn delete-btn" onclick="deletePost('${post.id}')">🗑️</button>
                            </div>
                        ` : ''}
                    </div>
                    ${editingPostId !== post.id ? `
                        <div class="post-content">${post.content}</div>
                        <div class="post-meta">
                            <div class="meta-item">👤 ${post.author}</div>
                            <div class="meta-item">🕐 ${formatTime(post.timestamp)}</div>
                            <div class="meta-item">💬 ${post.comments ? post.comments.length : 0} comentarios</div>
                            <button class="like-btn ${userLiked ? 'liked' : ''}" onclick="toggleLike('${post.id}', '${post.author}')">
                                ${userLiked ? '❤️' : '🤍'} ${post.likes ? post.likes.length : 0}
                            </button>
                        </div>

                        ${post.comments && post.comments.length > 0 ? `
                            <div class="comments-section">
                                ${post.comments.map(comment => {
                                    const commentLiked = comment.likes && comment.likes.includes(comment.author);
                                    return `
                                        <div class="comment">
                                            <div class="comment-header">
                                                <span class="comment-author">👤 ${comment.author}</span>
                                                <span class="comment-time">${formatTime(comment.timestamp)}</span>
                                            </div>
                                            <div class="comment-content">${comment.content}</div>
                                            <div class="comment-actions">
                                                <button class="like-btn ${commentLiked ? 'liked' : ''}" onclick="toggleCommentLike('${post.id}', '${comment.id}', '${comment.author}')">
                                                    ${commentLiked ? '❤️' : '🤍'} ${comment.likes ? comment.likes.length : 0}
                                                </button>
                                                <button class="action-btn delete-btn" onclick="deleteComment('${post.id}', '${comment.id}')">🗑️</button>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        ` : ''}

                        <div class="add-comment">
                            <input type="text" id="comment-author-${post.id}" placeholder="Tu nombre">
                            <textarea id="comment-content-${post.id}" placeholder="Escribe tu comentario..."></textarea>
                            <button class="comment-submit" onclick="addComment('${post.id}')">💬 Comentar</button>
                        </div>
                    ` : ''}
                </div>
            `;
        }).join('');
    }

    // Eventos sobre elementos que existen en la página del foro
    const searchEl = document.getElementById('searchInput');
    if (searchEl) {
        searchEl.addEventListener('input', (e) => {
            searchTerm = e.target.value;
            renderPosts();
        });
    }

    const categoryButtons = document.querySelectorAll('.category-btn');
    if (categoryButtons) {
        categoryButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedCategory = btn.dataset.category;
                renderPosts();
            });
        });
    }

    // Exponer funciones globales que el HTML inline usa (onclick)
    window.createPost = createPost;
    window.updatePost = updatePost;
    window.deletePost = deletePost;
    window.toggleLike = toggleLike;
    window.addComment = addComment;
    window.deleteComment = deleteComment;
    window.toggleCommentLike = toggleCommentLike;

    loadPosts();
});