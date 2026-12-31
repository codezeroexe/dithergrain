import { createElement as h, Fragment, useEffect, useRef, useState } from 'react';
import { PERMS } from '../../lib/data.js';
import { api, isExt } from '../../lib/env.js';
import { allow, REFUSED } from '../../lib/permissions.js';
import { keepPicture, pictureSrc } from '../../lib/picture.js';
import { clean, DEFAULTS, migrate } from '../../lib/settings.js';
import { Button } from '../parts.js';

// every permission the extension can hold, what it is for, and whether the browser has granted it
function Permissions({ row, group, toast }) {
  const [got, setGot] = useState(new Set());
  const live = isExt && !!api.permissions;
  const load = () => {
    if (live) api.permissions.getAll().then((a) => setGot(new Set([...(a.permissions || []), ...(a.origins || [])])));
  };
  useEffect(load, []);
  const flip = (x, on) => {
    const q = x.p ? { permissions: [x.p] } : { origins: [x.o] };
    (on ? api.permissions.remove(q).catch(() => false) : allow(q)).then((ok) => {
      load();
      toast(ok ? (on ? 'Removed' : 'Allowed') : REFUSED);
    });
  };
  return group(
    'Permissions',
    PERMS.map((x) => {
      const on = got.has(x.p || x.o);
      return row(
        x.p || x.o.replace('https://', '').replace('/*', ''),
        x.why,
        x.always
          ? h('span', { className: 'off' }, 'Always')
          : h(
              'button',
              { type: 'button', className: 'sbtn', disabled: !live, onClick: () => flip(x, on) },
              !live ? 'Extension only' : on ? 'Remove' : 'Allow',
            ),
      );
    }),
  );
}

// your image is kept beside the settings, and goes along in the file
async function download(s) {
  const pictureFile = s.picture ? await pictureSrc(s.picture) : null;
  const all = pictureFile ? { ...s, pictureFile } : s;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' }));
  a.download = 'dithergrain-tab.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function readSettings(file) {
  if (file.size > 9e6) throw new Error('That file is too big for a settings file');
  let o = null;
  try {
    o = JSON.parse(await file.text());
  } catch {
    // not JSON: the message below says so
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('That file is not a settings file');
  const picture = o.pictureFile ? await keepPicture(o.pictureFile).catch(() => '') : '';
  return migrate(clean({ ...o, picture }), o);
}

// a second press within a few seconds goes through with it
function Sure({ onSure }) {
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!asked) return;
    const id = setTimeout(() => setAsked(false), 4000);
    return () => clearTimeout(id);
  }, [asked]);
  const press = () => {
    setAsked(!asked);
    if (asked) onSure();
  };
  return h(Button, { tone: asked ? 'danger' : '', onClick: press }, asked ? 'Reset everything' : 'Reset');
}

export function DataTab({ s, set, p, row, group, btn }) {
  const file = useRef(null);
  async function load(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const before = s.picture && (await pictureSrc(s.picture));
    readSettings(f).then(
      (next) => {
        set(next);
        // the file may have brought a picture that took the place of yours
        p.undo('Settings imported', async () =>
          set(before ? { ...s, picture: await keepPicture(before).catch(() => '') } : s),
        );
      },
      (err) => p.toast(err.message),
    );
  }
  return h(
    Fragment,
    null,
    group('Settings', [
      row(
        'Export',
        'Everything here, as a file',
        btn('Export', () => download(s)),
      ),
      row(
        'Import',
        'Can be undone',
        h(
          Fragment,
          null,
          btn('Import', () => file.current.click()),
          h('input', { ref: file, type: 'file', accept: 'application/json', hidden: true, onChange: load }),
        ),
      ),
      row(
        'Reset',
        'Can be undone',
        h(Sure, {
          onSure() {
            set({ ...DEFAULTS });
            p.undo('Settings reset', () => set(s));
          },
        }),
      ),
    ]),
    h(Permissions, { row, group, toast: p.toast }),
  );
}
