import { useState, useEffect } from 'react';
import { api, isExt } from './env.js';
import { safeUrl, domain } from './url.js';

// ---- bookmarks: pick which ones are shortcuts ---------------------------------
const hasBookmarksApi = () => !!(isExt && api.bookmarks && api.bookmarks.getTree);

// items: every bookmark with a web address, with its folder (pid) and all folders above it (anc).
// folders: every named folder by id, with its node so a folder button can list what's inside.
function flatBookmarks(tree) {
  const items = [],
    folders = {};
  (function walk(nodes, path, anc) {
    (nodes || []).forEach((n) => {
      if (n.url) {
        const u = safeUrl(n.url);
        if (u)
          items.push({
            id: String(n.id),
            name: (n.title || domain(u)).slice(0, 60),
            url: u,
            path: path.join(' / '),
            pid: anc[anc.length - 1] || '',
            anc,
          });
      }
      if (n.children) {
        const named = !!n.title,
          a = named ? anc.concat(String(n.id)) : anc;
        if (named)
          folders[String(n.id)] = { id: String(n.id), name: n.title.slice(0, 60), path: path.join(' / '), node: n };
        walk(n.children, named ? path.concat(n.title) : path, a);
      }
    });
  })(tree, [], []);
  return { items, folders };
}

// what a folder holds, as sections: its own links first, then each folder inside it
function folderSections(f, max) {
  const out = [];
  let count = 0;
  (function walk(node, rel) {
    const links = [];
    (node.children || []).forEach((n) => {
      if (n.url && count < max) {
        const u = safeUrl(n.url);
        if (u) {
          links.push({ id: String(n.id), name: (n.title || domain(u)).slice(0, 60), url: u });
          count++;
        }
      }
    });
    if (links.length) out.push({ title: rel, links });
    (node.children || []).forEach((n) => {
      if (n.children && n.title) walk(n, rel ? `${rel} / ${n.title}` : n.title);
    });
  })(f.node, '');
  return { sections: out, full: count >= max };
}

const isFolder = (l) => !!(l && l.folder);

const linkKey = (l, i) => (l.folder ? `f${l.fid}` : l.url) + i;

function useBookmarks(on) {
  const st = useState(null),
    list = st[0],
    setList = st[1];
  useEffect(() => {
    if (!on || !hasBookmarksApi()) return;
    let live = true;
    function load() {
      api.bookmarks.getTree().then(
        (t) => {
          if (live) setList(flatBookmarks(t));
        },
        () => {
          if (live) setList({ items: [], folders: {} });
        },
      );
    }
    load();
    return () => {
      live = false;
    };
  }, [on]);
  return list;
}

function askBookmarks(toast, ok) {
  if (!isExt || !api.permissions) {
    toast('Bookmarks work in the installed extension');
    return;
  }
  api.permissions.request({ permissions: ['bookmarks'] }).then(
    (yes) => {
      if (!yes) {
        toast('Bookmarks not allowed');
        return;
      }
      if (hasBookmarksApi()) ok();
      else location.reload(); // some browsers add the API only on a fresh page
    },
    () => {
      toast('Bookmarks not allowed');
    },
  );
}

export { hasBookmarksApi, flatBookmarks, folderSections, isFolder, linkKey, useBookmarks, askBookmarks };
