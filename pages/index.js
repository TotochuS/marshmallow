import { useEffect, useState, useRef, useCallback } from 'react';
import path from 'path';
import fs from 'fs';

export default function Home({ lastUpload, serverPassword }) {
  const textareaRef = useRef(null);
  const [notificationText, setNotificationText] = useState('Your changes have been saved');
  const [notificationClass, setNotificationClass] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNotificationError, setIsNotificationError] = useState(false);

  // États pour l'authentification
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputPass, setInputPass] = useState('');

  // Vérification de la session au chargement
  useEffect(() => {
    if (sessionStorage.getItem('auth_marshmallow') === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    if (inputPass === serverPassword) {
      setIsAuthenticated(true);
      sessionStorage.setItem('auth_marshmallow', 'true');
    } else {
      alert('Mot de passe incorrect');
    }
  };

  const fetchFile = useCallback(async () => {
    try {
      const res = await fetch('/api/get-file');
      if (res.ok) {
        const data = await res.text();
        if (textareaRef.current) {
          textareaRef.current.value = data;
          autoResizeTextArea();
        }
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchFile();
    }
  }, [fetchFile, isAuthenticated]);

  const autoResizeTextArea = () => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
  };

  const saveContent = (content) => {
    fetch('/api/save-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ content }),
    })
      .then((res) => res.text())
      .then(() => showNotification('Successfully synced with server'))
      .catch((err) => console.error(err));
  };

  const showNotification = (message = 'Successfully synced with server', error = false) => {
    setNotificationText(message);
    setIsNotificationError(error);
    setNotificationClass('popup-notification-animation-in');
  };

  const handleAnimationEnd = (e) => {
    if (e.animationName === 'appearfromthetop') {
      setNotificationClass('popup-notification-animation-out');
    } else if (e.animationName === 'disapearfromthetop') {
      setNotificationClass('');
    }
  };

  const handleCopy = () => {
    const text = textareaRef.current.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => console.log('Text copied to clipboard'))
        .catch((err) => console.error('Failed to copy text: ', err));
    } else {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
  };

  const handlePaste = () => {
    if (!textareaRef.current) return;
    textareaRef.current.focus();
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText()
        .then((text) => {
          textareaRef.current.value = text;
          autoResizeTextArea();
          saveContent(textareaRef.current.value);
          showNotification();
        });
    }
  };

  const handleClear = () => {
    if (!textareaRef.current) return;
    textareaRef.current.value = '';
    autoResizeTextArea();
    saveContent('');
    showNotification();
  };

  const handleInput = (e) => {
    autoResizeTextArea();
    saveContent(e.target.value);
  };

  useEffect(() => {
    if (!isAuthenticated) return;

    const handleDragOver = (e) => { e.preventDefault(); setIsModalOpen(true); };
    const handleDragLeave = (e) => { e.preventDefault(); setIsModalOpen(false); };
    const handleDrop = (e) => {
      e.preventDefault();
      setIsModalOpen(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const fileInput = document.getElementById('files');
        fileInput.files = e.dataTransfer.files;
        document.getElementById('submit').click();
      }
    };

    document.body.addEventListener('dragover', handleDragOver);
    document.body.addEventListener('dragleave', handleDragLeave);
    document.addEventListener('drop', handleDrop);
    return () => {
      document.body.removeEventListener('dragover', handleDragOver);
      document.body.removeEventListener('dragleave', handleDragLeave);
      document.removeEventListener('drop', handleDrop);
    };
  }, [isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('files');
    if (!fileInput.files?.[0]) return;

    const formData = new FormData();
    formData.append('file', fileInput.files[0]);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload-file');
    xhr.onload = () => {
      if (xhr.status === 200) {
        showNotification('File uploaded, refreshing...');
        setTimeout(() => window.location.reload(), 1000);
      } else {
        showNotification('Error uploading file', true);
      }
    };
    xhr.send(formData);
  };

  // Écran de verrouillage si non authentifié
  if (!isAuthenticated) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'Quicksand, sans-serif', backgroundColor: '#fff' }}>
        <img src='/upload.png' alt="" width="80px" />
        <h2 style={{ margin: '20px 0' }}>Marshmallow est verrouillé</h2>
        <form onSubmit={handleLogin} style={{ display: 'flex', gap: '10px' }}>
          <input 
            type="password" 
            placeholder="Mot de passe" 
            value={inputPass}
            onChange={(e) => setInputPass(e.target.value)}
            style={{ padding: '10px', border: '1px solid black', borderRadius: '5px' }}
            autoFocus
          />
          <button type="submit" style={{ padding: '10px 20px', backgroundColor: 'black', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Entrer</button>
        </form>
      </div>
    );
  }

  return (
    <div>
      {isModalOpen && (
        <div className="modal">
          <div className="modal-content">
            <span className="close" onClick={() => setIsModalOpen(false)}>&times;</span>
            <h2>Drag and Drop</h2>
            <div className='upload'><img src='/upload.png' alt="" width="100px" /></div>
          </div>
        </div>
      )}

      <div className={`popup-notification ${notificationClass} ${isNotificationError ? 'error' : ''}`} onAnimationEnd={handleAnimationEnd}>
        {notificationText}
      </div>

      <div className="content">
        <h1>Marshmallow <span>(v2)</span></h1>
        <div className="filename">
          <a href={`/uploads/${lastUpload}`}><strong>{lastUpload || 'No uploads'}</strong></a>
        </div>
        <br />
        <a href={`/uploads/${lastUpload}`} id="img">
          {lastUpload && (lastUpload.toLowerCase().endsWith('.png') || lastUpload.toLowerCase().endsWith('.jpg') || lastUpload.toLowerCase().endsWith('.jpeg')) ?
            <img src={`/uploads/${lastUpload}`} alt="" width="100px" /> : <img src='/default-icon.png' alt="" width="100px" />
          }
        </a>
        <br />
        <div className="container">
          <div className="text-container">Drag and drop files or text here</div>
          <form id="upload-form" onSubmit={handleSubmit}>
            <label htmlFor="files" className="btn">Select File</label>
            <input id="files" type="file" style={{ display: 'none' }} onChange={() => document.getElementById('submit').click()} />
            <button type="submit" id="submit" style={{ display: 'none' }} />
          </form>
        </div>

        <textarea ref={textareaRef} placeholder="Paste text here..." rows={10} onInput={handleInput}></textarea>

        <div className="btns">
          <a href="#" onClick={handleClear}>❌</a>
          <a href="#" onClick={handleCopy}>📋</a>
          <a href="#" onClick={handlePaste}>📄</a>
          <a href={`/uploads/${lastUpload}`} id="dl-button">⬇️</a>
        </div>
        <br />
        <section>
          <span><b>marshmallow.rf.gd</b> - Simple paste and upload tool.</span>
          <footer className="footer">Created by @sachadvr</footer>
        </section>
      </div>
    </div>
  );
}

export async function getServerSideProps() {
  const uploadsDir = path.join(process.cwd(), 'uploads');
  let lastUpload = '';
  // On récupère le mot de passe depuis les variables d'environnement Render
  const serverPassword = process.env.APP_PASSWORD || 'admin';

  try {
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
    const files = fs.readdirSync(uploadsDir);
    if (files.length > 0) {
      files.sort((a, b) => fs.statSync(path.join(uploadsDir, b)).mtime.getTime() - fs.statSync(path.join(uploadsDir, a)).mtime.getTime());
      lastUpload = files[0];
    }
  } catch (e) { console.error(e); }

  return { props: { lastUpload, serverPassword } };
}
