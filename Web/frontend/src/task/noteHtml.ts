const ALLOWED_TAGS = new Set([
  'p', 'br', 'div', 'span', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'ul', 'ol', 'li', 'a', 'img',
  'h1', 'h2', 'h3', 'blockquote', 'pre', 'code', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
]);
const DROP_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'noscript', 'template', 'textarea', 'title', 'svg', 'math',
]);
const IMAGE_PATTERN = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/;

export function isRichNote(value: unknown): boolean {
  return typeof value === 'string' && /<\/?[a-zA-Z][^>]*>/.test(value);
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function noteToHtml(value?: string | null): string {
  if (!value) return '';
  return isRichNote(value) ? value : escapeHtml(value).replace(/\n/g, '<br>');
}

export function sanitizeFragment(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const clean = (node: Node): string => {
    let output = '';
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        output += escapeHtml(child.textContent ?? '');
        return;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) return;
      const el = child as Element;
      const tag = el.tagName.toLowerCase();
      if (DROP_TAGS.has(tag)) return;
      if (!ALLOWED_TAGS.has(tag)) {
        output += clean(el);
        return;
      }
      let attrs = '';
      if (tag === 'a') {
        const href = el.getAttribute('href') ?? '';
        if (/^(https?:\/\/|mailto:)\S*$/i.test(href)) {
          attrs += ` href="${escapeHtml(href).replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer"`;
        }
      } else if (tag === 'img') {
        const src = el.getAttribute('src') ?? '';
        if (!IMAGE_PATTERN.test(src)) return;
        attrs += ` src="${src}"`;
      } else if (tag === 'td' || tag === 'th') {
        ['colspan', 'rowspan'].forEach((name) => {
          const v = el.getAttribute(name) ?? '';
          if (/^\d{1,2}$/.test(v)) attrs += ` ${name}="${v}"`;
        });
      }
      output += ['br', 'img', 'hr'].includes(tag) ? `<${tag}${attrs}>` : `<${tag}${attrs}>${clean(el)}</${tag}>`;
    });
    return output;
  };
  return clean(doc.body);
}

export async function imageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Chỉ chấp nhận file ảnh');
  const MAX_CHARS = 1500000;
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Chỉ chấp nhận file ảnh'));
    reader.readAsDataURL(file);
  });
  if (file.type === 'image/gif' && source.length <= MAX_CHARS) return source;
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Chỉ chấp nhận file ảnh'));
    img.src = source;
  });
  let scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
    }
    for (const quality of [0.85, 0.6]) {
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.length <= MAX_CHARS) return url;
    }
    scale *= 0.7;
  }
  throw new Error('Ảnh quá lớn, hãy dùng ảnh nhỏ hơn');
}
