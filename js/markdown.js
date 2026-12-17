/* Tiny Markdown renderer for blog posts (no dependencies). */
window.MD = (function () {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  function inline(s) {
    // Backslash-escaped characters (e.g. \*) are shown as-is, not treated as formatting.
    s = s.replace(/\\([\\`*_{}\[\]()#+\-.!>~|])/g, (m, c) => "\u0001" + c.charCodeAt(0) + "\u0002");
    return esc(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2" loading="lazy">')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_]+)__/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
      .replace(/(^|\W)_([^_]+)_(?=\W|$)/g, "$1<em>$2</em>")
      .replace(/~~([^~]+)~~/g, "<del>$1</del>")
      .replace(/\u0001(\d+)\u0002/g, (m, n) => esc(String.fromCharCode(+n)));
  }

  /** Split "---\nkey: value\n---" front matter from the body. */
  function frontMatter(src) {
    const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    const meta = {};
    if (!m) return { meta, body: src };
    // Small YAML subset: "key: value", quoted values, and folded/literal blocks (">-", "|").
    const lines = m[1].split(/\r?\n/);
    for (let n = 0; n < lines.length; n++) {
      const mm = lines[n].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      if (!mm) continue;
      let v = mm[2].trim();
      const more = [];
      while (n + 1 < lines.length && /^\s+\S/.test(lines[n + 1])) more.push(lines[++n].trim());
      if (/^[>|][+-]?$/.test(v)) v = more.join(v[0] === "|" ? "\n" : " ");
      else if (more.length) v = [v, ...more].join(" ");
      if (/^'.*'$/s.test(v)) v = v.slice(1, -1).replace(/''/g, "'");
      else if (/^".*"$/s.test(v)) v = v.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n").replace(/\\\\/g, "\\");
      meta[mm[1]] = v;
    }
    return { meta, body: src.slice(m[0].length) };
  }

  function render(src) {
    const lines = src.replace(/\r/g, "").split("\n");
    let html = "", i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (/^```/.test(l)) {
        const buf = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        html += "<pre><code>" + esc(buf.join("\n")) + "</code></pre>";
        continue;
      }
      let m;
      if ((m = l.match(/^(#{1,4})\s+(.*)/))) { html += `<h${m[1].length + 1}>${inline(m[2])}</h${m[1].length + 1}>`; i++; continue; }
      if (/^(-{3,}|\*{3,})\s*$/.test(l)) { html += "<hr>"; i++; continue; }
      if (/^>\s?/.test(l)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ""));
        html += "<blockquote>" + inline(buf.join(" ")) + "</blockquote>";
        continue;
      }
      if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
        const ordered = /^\s*\d+\./.test(l);
        const buf = [];
        while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) buf.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ""));
        const tag = ordered ? "ol" : "ul";
        html += `<${tag}>` + buf.map((b) => "<li>" + inline(b) + "</li>").join("") + `</${tag}>`;
        continue;
      }
      if (!l.trim()) { i++; continue; }
      const buf = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>|\s*([-*]|\d+\.)\s)/.test(lines[i])) buf.push(lines[i++]);
      html += "<p>" + inline(buf.join(" ")) + "</p>";
    }
    return html;
  }

  return { render, frontMatter, esc };
})();
