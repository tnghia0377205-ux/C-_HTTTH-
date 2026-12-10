import React, { useEffect, useRef, useState } from 'react';
import { Heart, Newspaper } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import {
    getPostsAPI,
    createPostAPI,
    updatePostAPI,
    deletePostAPI,
    toggleLikePostAPI,
    addCommentPostAPI
} from '../../services/postService.js';
import { resolveAssetUrl } from '../../services/api.js';
import './PostList.css';

function PostList() {
    const { isAdmin, isOrganizer, user } = useAuth();
    const [commentDrafts, setCommentDrafts] = useState({});

    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingPost, setEditingPost] = useState(null);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [selectedImages, setSelectedImages] = useState([]);
    const [keptImages, setKeptImages] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [search, setSearch] = useState('');
    const fileInputRef = useRef(null);

    const loadPosts = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getPostsAPI();
            setPosts(response.data || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể tải danh sách bài viết.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPosts();
        const onSync = () => loadPosts();
        window.addEventListener('clb:sync', onSync);
        return () => window.removeEventListener('clb:sync', onSync);
    }, []);

    useEffect(() => {
        return () => {
            selectedImages.forEach(item => URL.revokeObjectURL(item.preview));
        };
    }, [selectedImages]);

    const resetForm = () => {
        setTitle('');
        setContent('');
        setSelectedImages([]);
        setKeptImages([]);
        setEditingPost(null);
        setShowForm(false);

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const openCreateForm = () => {
        resetForm();
        setShowForm(true);
    };

    const openEditForm = (post) => {
        setEditingPost(post);
        setTitle(post.title || '');
        setContent(post.content || '');
        setKeptImages(post.images || []);
        setSelectedImages([]);
        setShowForm(true);
    };

    const handleSelectImages = (event) => {
        const files = Array.from(event.target.files || []);

        if (keptImages.length + selectedImages.length + files.length > 5) {
            alert('Mỗi bài viết chỉ được có tối đa 5 ảnh.');
            event.target.value = '';
            return;
        }

        const validFiles = [];

        for (const file of files) {
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                alert('Chỉ chấp nhận ảnh JPG, JPEG, PNG hoặc WEBP.');
                continue;
            }

            if (file.size > 5 * 1024 * 1024) {
                alert(`Ảnh "${file.name}" vượt quá 5 MB.`);
                continue;
            }

            validFiles.push({
                file,
                preview: URL.createObjectURL(file)
            });
        }

        setSelectedImages(previous => [...previous, ...validFiles]);
        event.target.value = '';
    };

    const removeNewImage = (index) => {
        setSelectedImages(previous => {
            const item = previous[index];

            if (item) {
                URL.revokeObjectURL(item.preview);
            }

            return previous.filter((_, i) => i !== index);
        });
    };

    const removeKeptImage = (image) => {
        setKeptImages(previous => previous.filter(item => item !== image));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!title.trim() || !content.trim()) {
            alert('Vui lòng nhập đầy đủ tiêu đề và nội dung bài viết.');
            return;
        }

        if (keptImages.length + selectedImages.length > 5) {
            alert('Mỗi bài viết chỉ được có tối đa 5 ảnh.');
            return;
        }

        try {
            setSubmitting(true);

            const formData = new FormData();
            formData.append('title', title.trim());
            formData.append('content', content.trim());
            formData.append('keepImages', JSON.stringify(keptImages));

            selectedImages.forEach(item => {
                formData.append('images', item.file);
            });

            if (editingPost) {
                await updatePostAPI(editingPost._id, formData);
                alert('Cập nhật bài viết thành công.');
            } else {
                await createPostAPI(formData);
                alert('Đăng bài viết thành công.');
            }

            resetForm();
            await loadPosts();
        } catch (err) {
            alert(err.response?.data?.message || 'Không thể lưu bài viết.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (post) => {
        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn xóa bài viết "${post.title}" không?`
        );

        if (!confirmed) return;

        try {
            await deletePostAPI(post._id);
            alert('Đã xóa bài viết thành công.');
            await loadPosts();
        } catch (err) {
            alert(err.response?.data?.message || 'Không thể xóa bài viết.');
        }
    };

    const filteredPosts = posts.filter(post => {
        const keyword = search.toLowerCase().trim();

        return (
            post.title?.toLowerCase().includes(keyword) ||
            post.content?.toLowerCase().includes(keyword) ||
            post.author?.fullName?.toLowerCase().includes(keyword)
        );
    });

    const formatDate = (date) => {
        if (!date) return '';

        return new Date(date).toLocaleString('vi-VN', {
            dateStyle: 'long',
            timeStyle: 'short'
        });
    };

    return (
        <div className="posts-page">
            <div className="posts-header">
                <div>
                    <span className="posts-eyebrow">DẤU CHÂN TÌNH NGUYỆN</span>
                    <h1>Bảng tin hoạt động</h1>
                    <p>Cập nhật những tin tức và khoảnh khắc của câu lạc bộ.</p>
                </div>

                {(isAdmin || isOrganizer) && (
                    <button className="post-create-btn" onClick={openCreateForm}>
                        + Đăng bài viết
                    </button>
                )}
            </div>

            <div className="posts-toolbar">
                <input
                    type="text"
                    placeholder="Tìm kiếm bài viết..."
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                />
                <span>{filteredPosts.length} bài viết</span>
            </div>

            {showForm && (isAdmin || isOrganizer) && (
                <div className="post-form-card">
                    <div className="post-form-heading">
                        <h2>{editingPost ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}</h2>
                        <button type="button" onClick={resetForm}>Đóng</button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <label>Tiêu đề bài viết</label>
                        <input
                            type="text"
                            value={title}
                            onChange={event => setTitle(event.target.value)}
                            maxLength={200}
                            placeholder="Nhập tiêu đề bài viết..."
                            required
                        />

                        <label>Nội dung bài viết</label>
                        <textarea
                            value={content}
                            onChange={event => setContent(event.target.value)}
                            placeholder="Chia sẻ thông tin, hoạt động của câu lạc bộ..."
                            rows={6}
                            required
                        />

                        <label>Hình ảnh (tối đa 5 ảnh, mỗi ảnh không quá 5 MB)</label>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={handleSelectImages}
                        />

                        {(keptImages.length > 0 || selectedImages.length > 0) && (
                            <div className="post-image-preview">
                                {keptImages.map((image) => (
                                    <div className="post-preview-item" key={`old-${image}`}>
                                        <img src={resolveAssetUrl(image)} alt="Ảnh bài viết" />
                                        <button
                                            type="button"
                                            onClick={() => removeKeptImage(image)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}

                                {selectedImages.map((item, index) => (
                                    <div className="post-preview-item" key={item.preview}>
                                        <img src={item.preview} alt="Ảnh mới" />
                                        <button
                                            type="button"
                                            onClick={() => removeNewImage(index)}
                                        >
                                            ×
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <p className="post-image-count">
                            Đã chọn {keptImages.length + selectedImages.length}/5 ảnh
                        </p>

                        <div className="post-form-actions">
                            <button type="button" className="post-cancel-btn" onClick={resetForm}>
                                Hủy
                            </button>
                            <button type="submit" disabled={submitting}>
                                {submitting ? 'Đang lưu...' : editingPost ? 'Lưu thay đổi' : 'Đăng bài'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {loading ? (
                <div className="posts-message">Đang tải bài viết...</div>
            ) : error ? (
                <div className="posts-message posts-error">{error}</div>
            ) : filteredPosts.length === 0 ? (
                <div className="posts-empty">
                    <div className="posts-empty-icon">
                        <Newspaper size={34} strokeWidth={1.6} />
                    </div>
                    <h3>Chưa có bài viết nào</h3>
                    <p>
                        {search
                            ? 'Không tìm thấy bài viết phù hợp.'
                            : 'Các thông tin mới của câu lạc bộ sẽ xuất hiện tại đây.'}
                    </p>
                </div>
            ) : (
                <div className="posts-list">
                    {filteredPosts.map(post => (
                        <article className="post-card" key={post._id}>
                            <div className="post-card-header">
                                <div className="post-author-avatar">
                                    {post.author?.fullName?.charAt(0)?.toUpperCase() || 'A'}
                                </div>

                                <div className="post-author-info">
                                    <strong>{post.author?.fullName || 'Ban Chủ nhiệm'}</strong>
                                    <span>{formatDate(post.createdAt)}</span>
                                </div>

                                {(isAdmin || isOrganizer) && (
                                    <div className="post-admin-actions">
                                        <button onClick={() => openEditForm(post)}>
                                            Chỉnh sửa
                                        </button>
                                        {isAdmin && (
                                            <button onClick={() => handleDelete(post)}>
                                                Xóa
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="post-card-content">
                                <h2>{post.title}</h2>
                                <p>{post.content}</p>
                            </div>

                            {post.images?.length > 0 && (
                                <div className={`post-gallery ${post.images.length === 1 ? 'single-image' : ''}`}>
                                    {post.images.map((image, index) => (
                                        <a
                                            href={resolveAssetUrl(image)}
                                            target="_blank"
                                            rel="noreferrer"
                                            key={`${image}-${index}`}
                                        >
                                            <img
                                                src={resolveAssetUrl(image)}
                                                alt={`Hình ảnh bài viết ${index + 1}`}
                                                loading="lazy"
                                            />
                                        </a>
                                    ))}
                                </div>
                            )}

                            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            try {
                                                const res = await toggleLikePostAPI(post._id);
                                                setPosts((prev) => prev.map((p) => (p._id === post._id ? res.data : p)));
                                            } catch {}
                                        }}
                                        style={{
                                            padding: '6px 12px',
                                            borderRadius: 99,
                                            border: '1px solid rgba(15, 23, 42, 0.12)',
                                            background: (post.likes || []).includes(user?.id || user?._id) ? '#fee2e2' : '#f8fafc',
                                            color: (post.likes || []).includes(user?.id || user?._id) ? '#dc2626' : '#334155',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 6
                                        }}
                                    >
                                        <Heart
                                            size={14}
                                            strokeWidth={1.85}
                                            fill={(post.likes || []).includes(user?.id || user?._id) ? 'currentColor' : 'none'}
                                        />
                                        Yêu thích ({post.likes?.length || 0})
                                    </button>
                                    <span style={{ fontSize: 13, color: '#64748b' }}>
                                        {(post.comments || []).length} bình luận
                                    </span>
                                </div>

                                {(post.comments || []).length > 0 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                                        {post.comments.map((c) => (
                                            <div key={c._id} style={{ background: '#f8fafc', padding: '7px 10px', borderRadius: 8, fontSize: 13 }}>
                                                <strong>{c.authorName}:</strong> {c.content}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <form
                                    onSubmit={async (e) => {
                                        e.preventDefault();
                                        const text = (commentDrafts[post._id] || '').trim();
                                        if (!text) return;
                                        try {
                                            const res = await addCommentPostAPI(post._id, text);
                                            setPosts((prev) => prev.map((p) => (p._id === post._id ? res.data : p)));
                                            setCommentDrafts((prev) => ({ ...prev, [post._id]: '' }));
                                        } catch {}
                                    }}
                                    style={{ display: 'flex', gap: 8 }}
                                >
                                    <input
                                        type="text"
                                        placeholder="Viết bình luận..."
                                        value={commentDrafts[post._id] || ''}
                                        onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post._id]: e.target.value }))}
                                        style={{ flex: 1, padding: '7px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                                    />
                                    <button
                                        type="submit"
                                        style={{ padding: '7px 14px', borderRadius: 8, border: 'none', background: '#087bd4', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}
                                    >
                                        Gửi
                                    </button>
                                </form>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}

export default PostList;
