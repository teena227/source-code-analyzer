

export function buildExpandedContext(retrieved, neighbors) {
  
  const fileOrder = [];
  for (const c of retrieved) {
    if (!fileOrder.includes(c.metadata.filePath)) fileOrder.push(c.metadata.filePath);
  }

  const byFile = new Map();
  for (const c of neighbors) {
    const list = byFile.get(c.metadata.filePath) || [];
    list.push(c);
    byFile.set(c.metadata.filePath, list);
  }

  const blocks = [];

  for (const filePath of fileOrder) {
    const chunks = (byFile.get(filePath) || []).sort(
      (a, b) => a.metadata.chunkIndex - b.metadata.chunkIndex
    );

    const lines = new Map(); 
    for (const c of chunks) {
      if (c.metadata.startLine == null) {
    
        blocks.push({ filePath, header: filePath, body: c.text });
        continue;
      }
      c.text.split("\n").forEach((line, i) => {
        const no = c.metadata.startLine + i;
        const existing = lines.get(no);
        
        if (existing === undefined || line.length > existing.length) {
          lines.set(no, line);
        }
      });
    }

    
    const nos = [...lines.keys()].sort((a, b) => a - b);
    let start = null;
    let prev = null;
    let buffer = [];

    const flush = () => {
      if (start === null) return;
      blocks.push({
        filePath,
        header: `${filePath} (lines ${start}-${prev})`,
        body: buffer.join("\n"),
      });
    };

    for (const no of nos) {
      if (start !== null && no === prev + 1) {
        buffer.push(`${no}: ${lines.get(no)}`);
      } else {
        flush();
        start = no;
        buffer = [`${no}: ${lines.get(no)}`];
      }
      prev = no;
    }
    flush();
  }

  return blocks
    .map((b, i) => `[Source ${i + 1}] ${b.header}\n${b.body}`)
    .join("\n\n---\n\n");
}