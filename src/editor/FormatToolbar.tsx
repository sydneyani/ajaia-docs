import type { ReactNode } from 'react';
import type { Editor } from '@tiptap/react';
import { BoldIcon, ItalicIcon, ListIcon, NumberedIcon, RedoIcon, UnderlineIcon, UndoIcon } from '../components/Icons';

type FormatToolbarProps = {
  editor: Editor | null;
  disabled: boolean;
  words: number;
  characters: number;
};

export function FormatToolbar({ editor, disabled, words, characters }: FormatToolbarProps) {
  const locked = disabled || !editor;

  function run(command: (editor: Editor) => void) {
    if (!editor || disabled) return;
    command(editor);
  }

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting" data-locked={disabled ? 'true' : 'false'}>
      <div className="style-group" role="group" aria-label="Text style">
        <StyleButton
          label="Normal text"
          short="Text"
          pressed={Boolean(editor) && !editor?.isActive('heading')}
          disabled={locked}
          onClick={() => run((current) => current.chain().focus().setParagraph().run())}
        />
        <StyleButton
          label="Heading 1"
          short="H1"
          pressed={Boolean(editor?.isActive('heading', { level: 1 }))}
          disabled={locked}
          onClick={() => run((current) => current.chain().focus().setHeading({ level: 1 }).run())}
        />
        <StyleButton
          label="Heading 2"
          short="H2"
          pressed={Boolean(editor?.isActive('heading', { level: 2 }))}
          disabled={locked}
          onClick={() => run((current) => current.chain().focus().setHeading({ level: 2 }).run())}
        />
        <StyleButton
          label="Heading 3"
          short="H3"
          pressed={Boolean(editor?.isActive('heading', { level: 3 }))}
          disabled={locked}
          onClick={() => run((current) => current.chain().focus().setHeading({ level: 3 }).run())}
        />
      </div>
      <span className="tool-sep" aria-hidden="true" />
      <IconButton
        label="Bold"
        shortcut="Ctrl+B"
        pressed={Boolean(editor?.isActive('bold'))}
        disabled={locked}
        onClick={() => run((current) => current.chain().focus().toggleBold().run())}
      >
        <BoldIcon />
      </IconButton>
      <IconButton
        label="Italic"
        shortcut="Ctrl+I"
        pressed={Boolean(editor?.isActive('italic'))}
        disabled={locked}
        onClick={() => run((current) => current.chain().focus().toggleItalic().run())}
      >
        <ItalicIcon />
      </IconButton>
      <IconButton
        label="Underline"
        shortcut="Ctrl+U"
        pressed={Boolean(editor?.isActive('underline'))}
        disabled={locked}
        onClick={() => run((current) => current.chain().focus().toggleUnderline().run())}
      >
        <UnderlineIcon />
      </IconButton>
      <span className="tool-sep" aria-hidden="true" />
      <IconButton
        label="Bulleted list"
        pressed={Boolean(editor?.isActive('bulletList'))}
        disabled={locked}
        onClick={() => run((current) => current.chain().focus().toggleBulletList().run())}
      >
        <ListIcon />
      </IconButton>
      <IconButton
        label="Numbered list"
        pressed={Boolean(editor?.isActive('orderedList'))}
        disabled={locked}
        onClick={() => run((current) => current.chain().focus().toggleOrderedList().run())}
      >
        <NumberedIcon />
      </IconButton>
      <span className="tool-sep" aria-hidden="true" />
      <IconButton
        label="Undo"
        shortcut="Ctrl+Z"
        disabled={locked || !editor?.can().undo()}
        onClick={() => run((current) => current.chain().focus().undo().run())}
      >
        <UndoIcon />
      </IconButton>
      <IconButton
        label="Redo"
        shortcut="Ctrl+Shift+Z"
        disabled={locked || !editor?.can().redo()}
        onClick={() => run((current) => current.chain().focus().redo().run())}
      >
        <RedoIcon />
      </IconButton>
      <div className="toolbar-meta" data-testid="word-count">
        <span>
          {words.toLocaleString()} {words === 1 ? 'word' : 'words'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {characters.toLocaleString()} {characters === 1 ? 'character' : 'characters'}
        </span>
      </div>
    </div>
  );
}

function StyleButton({
  label,
  short,
  pressed,
  disabled,
  onClick,
}: {
  label: string;
  short: string;
  pressed: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="tool-btn tool-text"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      title={disabled ? 'View only' : label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {short}
    </button>
  );
}

function IconButton({
  label,
  shortcut,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  shortcut?: string;
  pressed?: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const title = disabled ? 'View only' : shortcut ? `${label} (${shortcut})` : label;
  return (
    <button
      type="button"
      className="tool-btn"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      title={title}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
