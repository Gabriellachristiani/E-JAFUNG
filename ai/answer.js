"use strict";
// Marked is used only to tokenize. Model output must never become HTML, attributes or requests.
function renderAnswer(source) {
  const create = tag => document.createElement(tag);
  const answer = create("div");
  answer.className = "answer";

  function snippet(text, language) {
    const block = create("div");
    block.className = "snippet";
    const toolbar = create("div");
    const formula = /^=/.test(text.trimStart());
    const label = create("span");
    label.textContent = formula ? "Rumus" : language?.split(/\s/)[0] || "Kode";
    const copy = create("button");
    copy.type = "button";
    copy.textContent = "Salin";
    copy.setAttribute("aria-live", "polite");
    const pre = create("pre");
    const code = create("code");
    code.textContent = text;
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = "Tersalin";
      } catch {
        window.getSelection().selectAllChildren(code);
        copy.textContent = "Salin manual";
      }
      setTimeout(() => { copy.textContent = "Salin"; }, 2200);
    };
    pre.append(code);
    toolbar.append(label, copy);
    block.append(toolbar, pre);
    return block;
  }

  function table(token) {
    const wrap = create("div");
    wrap.className = "answer-table";
    wrap.tabIndex = 0;
    wrap.setAttribute("role","region");
    wrap.setAttribute("aria-label","Tabel jawaban, geser jika kolom belum terlihat");
    const grid = create("table");
    const head = grid.createTHead();
    const body = grid.createTBody();
    function row(section, cells, tag) {
      const tr = section.insertRow();
      cells.forEach((cell,i) => {
        const field = create(tag);
        if (tag === "th") field.scope = "col";
        if (token.align[i]) field.className = "align-" + token.align[i];
        render(field,cell.tokens);
        tr.append(field);
      });
    }
    row(head,token.header,"th");
    for (const cells of token.rows) row(body,cells,"td");
    wrap.append(grid);
    return wrap;
  }

  function render(parent,tokens) {
    for (const token of tokens) {
      const {type, text} = token;
      switch (type) {
        case "space": case "hr": case "def": break;
        case "br": parent.append(create("br")); break;
        case "table": parent.append(table(token)); break;
        case "code": parent.append(snippet(text,token.lang)); break;
        case "codespan": {
          const code = create("code");
          code.textContent = text;
          parent.append(code);
          break;
        }
        case "list": {
          const list = create(token.ordered ? "ol" : "ul");
          if (token.ordered) list.start = token.start;
          for (const item of token.items) {
            const li = create("li");
            if (item.task) li.append(item.checked ? "Selesai · " : "Belum · ");
            render(li,item.tokens);
            list.append(li);
          }
          parent.append(list);
          break;
        }
        case "paragraph": case "heading": case "strong": case "em": case "del": case "blockquote": {
          const only = token.tokens.length === 1 && token.tokens[0];
          if (type === "paragraph" && only && ["codespan","text"].includes(only.type) &&
              /^=[^\n]+$/.test(only.text)) {
            parent.append(snippet(only.text));
            break;
          }
          const tag = type === "paragraph" ? "p" : type === "heading" ? "h2" : type;
          const node = create(tag);
          render(node,token.tokens);
          parent.append(node);
          break;
        }
        case "link":
          render(parent, token.tokens);
          if (text !== token.href && /^https?:\/\//i.test(token.href)) parent.append(" ("+token.href+")");
          break;
        case "text":
          if (token.tokens) render(parent,token.tokens);
          else parent.append(text);
          break;
        default: parent.append(text ?? token.raw ?? "");
      }
    }
  }

  try {
    render(answer,window.marked.lexer(source,{gfm:true,breaks:true}));
  } catch {
    // A malformed answer or missing parser must not prevent opening the conversation.
    answer.textContent = source;
    answer.classList.add("plain");
  }
  return answer;
}
