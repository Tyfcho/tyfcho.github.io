(() => {
  "use strict";

  const pages = [
    {group:"Overview",title:"Home",path:"index.md"},
    {group:"Overview",title:"Hosting the docs",path:"hosting.md"},
    {group:"Getting started",title:"Installation and first steps",path:"getting-started.md"},
    {group:"Logic",title:"Power channels",path:"power.md"},
    {group:"Logic",title:"Circuits",path:"circuits.md"},
    {group:"Controls",title:"Physical I/O",path:"io.md"},
    {group:"Controls",title:"Factories",path:"factories.md"},
    {group:"Controls",title:"Control panels",path:"panels.md"},
    {group:"Controls",title:"Attraction claims",path:"claims.md"},
    {group:"Systems",title:"Input reset rules",path:"resets.md"},
    {group:"Systems",title:"SCADA",path:"scada.md"},
    {group:"Systems",title:"Automatic playbooks",path:"playbooks.md"},
    {group:"Systems",title:"Playbook operator guide",path:"playbook-guide.md"},
    {group:"Reference",title:"Permissions",path:"permissions.md"},
    {group:"Reference",title:"Diagnostics",path:"diagnostics.md"},
    {group:"Reference",title:"Data files",path:"reference/data-files.md"},
    {group:"Architecture",title:"Attraction and I/O storage",path:"architecture/attraction-storage.md"},
    {group:"Testing",title:"Issue #71 MVP checklist",path:"testing/issue-71-mvp-checklist.md"}
  ];

  const byPath = new Map(pages.map(page => [page.path,page]));
  const content = document.getElementById("content");
  const navigation = document.getElementById("navigation");
  const toc = document.getElementById("toc");
  const search = document.getElementById("search");
  const searchResults = document.getElementById("search-results");
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menu-toggle");
  const cache = new Map();
  let activePath = "index.md";
  let renderSequence = 0;
  let searchIndex = [];

  if (window.marked) {
    marked.setOptions({gfm:true,breaks:false,headerIds:false,mangle:false});
  }

  function slug(text) {
    return text.toLowerCase().trim().replace(/[\x60*_~]/g,"").replace(/[^\p{L}\p{N} -]/gu,"").replace(/\s+/g,"-");
  }

  function assignHeadingIds() {
    const used = new Set();
    content.querySelectorAll("h1,h2,h3,h4").forEach(heading => {
      const base = slug(heading.textContent) || "section";
      let id = base;
      let suffix = 2;
      while (used.has(id)) id = base + "-" + suffix++;
      used.add(id);
      heading.id = id;
    });
  }

  function pageUrl(path) {
    return "./" + path.split("/").map(encodeURIComponent).join("/") + "?v=20261228-2";
  }

  function resolveLink(href, currentPath) {
    if (!href || /^(https?:|mailto:|tel:|data:|#|\/\/)/i.test(href)) return href;
    const url = new URL(href, new URL(pageUrl(currentPath), location.href));
    if (url.pathname.endsWith(".md")) {
      const prefix = new URL("./", location.href).pathname;
      const path = decodeURIComponent(url.pathname.startsWith(prefix)
        ? url.pathname.slice(prefix.length)
        : url.pathname.replace(/^\//,""));
      return "#/" + path + url.hash;
    }
    if (/\.(png|jpe?g|gif|svg|webp)$/i.test(url.pathname)) {
      return url.pathname + url.search + url.hash;
    }
    return href;
  }

  function rewriteHtml(html, currentPath) {
    const doc = new DOMParser().parseFromString(html,"text/html");
    doc.querySelectorAll("a[href]").forEach(anchor => {
      anchor.setAttribute("href",resolveLink(anchor.getAttribute("href"),currentPath));
    });
    doc.querySelectorAll("img[src]").forEach(img => {
      const src = img.getAttribute("src");
      if (src && !/^(https?:|data:|\/\/)/i.test(src)) {
        const url = new URL(src,new URL(pageUrl(currentPath),location.href));
        img.setAttribute("src",url.pathname + url.search);
      }
    });
    return doc.body.innerHTML;
  }

  async function loadPage(path) {
    if (cache.has(path)) return cache.get(path);

    const pending = (async () => {
      if (!window.marked || !window.DOMPurify) {
        throw new Error("The Markdown renderer or HTML sanitizer could not be loaded. Check the connection to the documentation CDN and reload the page.");
      }
      const response = await fetch(pageUrl(path),{
        headers:{Accept:"text/markdown, text/plain;q=0.9"}
      });
      if (!response.ok) {
        throw new Error("Could not load docs/" + path + " (" + response.status + ").");
      }

      const markdown = await response.text();
      const normalized = markdown.replace(
        /<div class="grid cards" markdown>\s*([\s\S]*?)\s*<\/div>/g,
        (_,inner) => {
          const cards = marked.parse(inner.replace(/:material-[a-z0-9-]+:/gi,""));
          return '<div class="grid cards">' + cards + '</div>';
        }
      );
      const html = marked.parse(normalized);
      const safe = DOMPurify.sanitize(rewriteHtml(html,path),{
        USE_PROFILES:{html:true},
        ADD_ATTR:["target","rel"]
      });
      return {markdown,html:safe};
    })();

    cache.set(path,pending);
    try {
      return await pending;
    } catch (error) {
      cache.delete(path);
      throw error;
    }
  }

  function renderNavigation() {
    const groups = [...new Set(pages.map(page => page.group))];
    navigation.innerHTML = groups.map(group => {
      const links = pages.filter(page => page.group === group).map(page =>
        '<a class="nav-link" data-path="' + page.path + '" href="#/' + page.path + '">' + page.title + '</a>'
      ).join("");
      return '<section class="nav-group"><div class="nav-group-title">' + group + '</div>' + links + '</section>';
    }).join("");
  }

  function renderToc() {
    const headings = [...content.querySelectorAll("h2,h3")];
    toc.innerHTML = headings.length
      ? '<div class="toc-title">ON THIS PAGE</div>' + headings.map(heading =>
          '<a class="level-' + heading.tagName.toLowerCase() + '" href="#' + heading.id + '">' + heading.textContent + '</a>'
        ).join("")
      : "";
  }

  function prepareContent() {
    assignHeadingIds();
    const h1 = content.querySelector("h1");
    if (h1) {
      const eyebrow = document.createElement("div");
      eyebrow.className = "eyebrow";
      eyebrow.textContent = byPath.get(activePath)?.group || "Documentation";
      h1.before(eyebrow);
    }

    content.querySelectorAll("a[href^='http']").forEach(anchor => {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    });

    content.querySelectorAll("pre").forEach(pre => {
      const code = pre.querySelector("code");
      if (!code || pre.querySelector(".copy-code")) return;

      const button = document.createElement("button");
      button.className = "copy-code";
      button.type = "button";
      button.textContent = "Copy code";
      button.setAttribute("aria-label","Copy code block");
      button.addEventListener("click",async () => {
        try {
          await navigator.clipboard.writeText(code.innerText);
          button.textContent = "Copied";
          window.setTimeout(() => { button.textContent = "Copy code"; },1200);
        } catch {
          button.textContent = "Select code";
        }
      });
      pre.append(button);
    });
  }

  async function render(path) {
    if (!byPath.has(path)) path = "index.md";
    const sequence = ++renderSequence;
    activePath = path;
    content.innerHTML = '<div class="loading"><span class="spinner"></span> Loading documentation…</div>';

    try {
      const page = await loadPage(path);
      if (sequence !== renderSequence) return;

      content.innerHTML = page.html;
      prepareContent();
      renderToc();
      document.querySelectorAll(".nav-link").forEach(anchor => {
        anchor.classList.toggle("active",anchor.dataset.path === path);
        if (anchor.dataset.path === path) anchor.setAttribute("aria-current","page");
        else anchor.removeAttribute("aria-current");
      });
      document.title = (byPath.get(path)?.title || "Documentation") + " · TrainCartsLogic";
      if (window.innerWidth <= 760) {
        sidebar.classList.remove("open");
        menuToggle.setAttribute("aria-expanded","false");
      }
      content.focus({preventScroll:true});
    } catch (error) {
      if (sequence !== renderSequence) return;
      const message = String(error.message).replace(/[&<>"]/g,char => ({
        "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"
      }[char]));
      content.innerHTML = '<div class="error"><strong>Documentation unavailable</strong><p>' + message +
        '</p><p>Open the <a href="https://github.com/Tyfcho/TrainCartsLogic/tree/master/docs">Markdown source on GitHub</a>.</p></div>';
      toc.innerHTML = "";
    }
  }

  async function buildSearchIndex() {
    const results = new Array(pages.length);
    let nextIndex = 0;
    async function indexWorker() {
      while (nextIndex < pages.length) {
        const index = nextIndex++;
        const page = pages[index];
        try {
          const data = await loadPage(page.path);
          const temp = document.createElement("div");
          temp.innerHTML = data.html;
          results[index] = {...page,text:(temp.textContent || "").toLowerCase()};
        } catch {
          results[index] = {...page,text:""};
        }
      }
    }

    await Promise.all(Array.from(
      {length:Math.min(4,pages.length)},
      () => indexWorker()
    ));
    searchIndex = results;
    search.disabled = false;
    search.placeholder = "Search documentation…";
    search.setAttribute("aria-label","Search documentation");
  }

  function showSearch(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      searchResults.hidden = true;
      searchResults.innerHTML = "";
      return;
    }

    const hits = searchIndex.map(page => ({
      ...page,
      score:(page.title.toLowerCase().includes(q) ? 5 : 0) + (page.text.split(q).length - 1)
    })).filter(page => page.score > 0).sort((a,b) => b.score - a.score).slice(0,9);

    searchResults.innerHTML = hits.length
      ? hits.map(page =>
          '<a class="search-result" href="#/' + page.path + '"><strong>' + page.title +
          '</strong><small>' + page.group + ' · ' + page.path + '</small></a>'
        ).join("")
      : '<div class="search-result"><small>No matching pages found.</small></div>';
    searchResults.hidden = false;
  }

  window.addEventListener("hashchange",() => {
    const raw = location.hash.replace(/^#\/?/,"");
    let decoded;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      decoded = "index.md";
    }

    if (!decoded.includes("/") && !byPath.has(decoded)) {
      const heading = document.getElementById(decoded);
      if (heading) {
        heading.scrollIntoView();
        return;
      }
    }

    const [path,...anchor] = decoded.split("#");
    render(path || "index.md").then(() => {
      if (anchor.length) {
        window.setTimeout(() => document.getElementById(anchor.join("#"))?.scrollIntoView(),30);
      } else {
        window.scrollTo(0,0);
      }
    });
  });

  search.addEventListener("input",() => showSearch(search.value));
  search.addEventListener("focus",() => {
    if (search.value) showSearch(search.value);
  });
  document.addEventListener("click",event => {
    if (!searchResults.contains(event.target) && event.target !== search) {
      searchResults.hidden = true;
    }
  });
  document.addEventListener("keydown",event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      search.focus();
    }
    if (event.key === "Escape") {
      searchResults.hidden = true;
      search.blur();
    }
  });
  menuToggle.addEventListener("click",() => {
    const open = sidebar.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded",String(open));
  });

  renderNavigation();
  search.disabled = true;
  search.placeholder = "Indexing documentation…";
  let initial = "index.md";
  try {
    initial = decodeURIComponent(location.hash.replace(/^#\/?/,"") || "index.md").split("#")[0];
  } catch {
    // Keep the home page as a safe fallback for malformed URLs.
  }
  render(initial);
  buildSearchIndex();
})();