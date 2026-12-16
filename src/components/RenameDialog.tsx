import { useState, type FormEvent } from 'react';
import { Dialog } from './Dialog';

type RenameDialogProps = {
  title: string;
  onClose: () => void;
  onRename: (title: string) => void;
};

export function RenameDialog({ title, onClose, onRename }: RenameDialogProps) {
  const [value, setValue] = useState(title);
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
    if (!next) {
      setError('Title cannot be empty.');
      return;
    }
    if (next.length > 120) {
      setError('Title must be 120 characters or fewer.');
      return;
    }
    onRename(next);
  }

  return (
    <Dialog title="Rename document" subtitle="The new name is saved with the document." onClose={onClose} narrow>
      <form className="dialog-body" onSubmit={submit}>
        <label className="field">
          <span className="field-label">Title</span>
          <input
            value={value}
            maxLength={120}
            onChange={(event) => setValue(event.target.value)}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Rename
          </button>
        </div>
      </form>
    </Dialog>
  );
}
