import React from "react";
import { Paperclip, Smile, Send, Loader2, X, Reply, Edit2, FileIcon, Check } from "lucide-react";

export default function ChatInput({
  message,
  setMessage,
  sendMessage,
  handleFileUpload,
  previewFile,
  setPreviewFile,
  showEmojiMenu,
  setShowEmojiMenu,
  emojis,
  replyingTo,
  setReplyingTo,
  editingMessage,
  setEditingMessage,
  sending,
  honeypot,
  setHoneypot,
  emojiMenuRef
}) {
  const textareaRef = React.useRef(null);

  React.useEffect(() => {
    if (message === "" && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [message]);

  return (
    <footer className="p-4 mb-2 sm:p-6 bg-white dark:bg-gray-950 border-t border-gray-50 dark:border-gray-900 relative">
      {/* Reply Preview */}
      {replyingTo && (
        <div className="max-w-4xl mx-auto mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl flex items-center justify-between border border-emerald-100 dark:border-emerald-900 shadow-sm animate-fade-in">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="p-2 bg-emerald-500 text-white rounded-xl">
              <Reply size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-emerald-600   tracking-widest">Replying to {replyingTo.senderName}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 truncate italic">"{replyingTo.text}"</p>
            </div>
          </div>
          <button onClick={() => setReplyingTo(null)} className="p-2 text-gray-400 hover:text-red-500 rounded-xl transition-all">
            <X size={18} />
          </button>
        </div>
      )}

      {/* Editing Preview */}
      {editingMessage && (
        <div className="max-w-4xl mx-auto mb-4 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-2xl flex items-center justify-between border border-blue-100 dark:border-blue-900 shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500 text-white rounded-xl">
              <Edit2 size={16} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-blue-600   tracking-widest">Editing Message</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 italic">Modify your message below</p>
            </div>
          </div>
          <button onClick={() => { setEditingMessage(null); setMessage(""); }} className="p-2 text-gray-400 hover:text-red-500 rounded-xl transition-all">
            <X size={18} />
          </button>
        </div>
      )}

      {/* File Preview */}
      {previewFile && (
        <div className="max-w-4xl mx-auto mb-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-2xl flex items-center justify-between border border-gray-100 dark:border-gray-800 shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
              <FileIcon size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200 truncate">{previewFile.name}</p>
              <p className="text-[10px] font-medium text-gray-500   tracking-widest">{(previewFile.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          </div>
          <button onClick={() => setPreviewFile(null)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-all">
            <X size={18} />
          </button>
        </div>
      )}

      <form onSubmit={sendMessage} className="max-w-4xl mx-auto flex items-end gap-2 sm:gap-4 relative">
        <input type="text" value={honeypot} onChange={e => setHoneypot(e.target.value)} className="hidden" autoComplete="off" />

        <div className="flex shrink-0 mb-1 gap-1">
          <label className="p-2.5 cursor-pointer text-gray-400 hover:text-emerald-600 rounded-full hover:bg-gray-50 dark:hover:bg-gray-900 transition-all" title="Attach file">
            <input type="file" className="hidden" onChange={handleFileUpload} />
            <Paperclip size={20} />
          </label>
          <button type="button" onClick={() => setShowEmojiMenu(!showEmojiMenu)} className={`p-2.5 rounded-full transition-all ${showEmojiMenu ? 'bg-gray-50 dark:bg-gray-900 text-emerald-600' : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 hover:text-emerald-600'}`}>
            <Smile size={20} />
          </button>
        </div>

        <div className="flex-1 relative flex items-end bg-gray-50 dark:bg-gray-900 rounded-[24px] p-1.5 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all border border-transparent focus-within:border-emerald-500/30">
          <textarea
            ref={textareaRef}
            rows={1}
            value={message}
            onChange={e => {
              setMessage(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(e);
              }
            }}
            placeholder={editingMessage ? "Edit your message..." : previewFile ? "Add a message about this file..." : "Type a message..."}
            className="w-full py-3 px-4 bg-transparent text-sm font-medium outline-none resize-none no-scrollbar min-h-[44px] max-h-[120px] dark:text-white"
          />
          <button
            disabled={(!message.trim() && !previewFile) || sending}
            className="shrink-0 w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md hover:shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100 ml-2"
          >
            {sending ? <Loader2 size={16} className="animate-spin" /> : editingMessage ? <Check size={16} /> : <Send size={16} className="ml-1" />}
          </button>
        </div>
      </form>

      {showEmojiMenu && (
        <div
          ref={emojiMenuRef}
          className="absolute bottom-full left-6 mb-6 p-4 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl shadow-2xl flex flex-wrap gap-2 animate-fade-in max-w-[300px] z-20"
        >
          {emojis.map(e => (
            <button key={e} onClick={() => { setMessage(v => v + e); setShowEmojiMenu(false); }} className="text-xl hover:scale-125 transition-transform p-1">
              {e}
            </button>
          ))}
        </div>
      )}
    </footer>
  );
}
