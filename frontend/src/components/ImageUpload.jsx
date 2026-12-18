import { useState } from 'react';
import axios from 'axios';

export default function ImageUpload({ label = 'Upload Image', value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setUploading(true);
    setError('');
    try {
      const { data } = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onChange(data.imageUrl);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Use JPG, PNG, WEBP, or GIF (max 5MB).');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="form-group">
      <label>{label}</label>
      <input
        type="file"
        accept="image/*"
        className="form-control"
        onChange={handleFileChange}
        disabled={uploading}
      />

      {uploading && (
        <small style={{ color: 'var(--color-muted)', display: 'block', marginTop: '6px' }}>
          Uploading image from device...
        </small>
      )}
      {error && (
        <small style={{ color: 'var(--color-danger)', display: 'block', marginTop: '6px' }}>
          {error}
        </small>
      )}

      {value && (
        <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <img
            src={value}
            alt="Uploaded preview"
            style={{
              width: '160px',
              height: '100px',
              objectFit: 'cover',
              borderRadius: '6px',
              border: '1px solid var(--color-border)',
            }}
          />
          <button type="button" className="btn btn-outline" onClick={() => onChange('')}>
            Remove
          </button>
        </div>
      )}
    </div>
  );
}