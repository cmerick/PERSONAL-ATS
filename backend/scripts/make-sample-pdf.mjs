import { writeFileSync } from "node:fs";
import path from "node:path";

const header = "%PDF-1.4\n";
const content =
  "BT /F1 12 Tf 72 720 Td (Joao da Silva) Tj 0 -20 Td (joao.silva@email.com) Tj 0 -20 Td (Desenvolvedor Fullstack com React Node.js PostgreSQL) Tj 0 -20 Td (Experiencia profissional de 6 anos) Tj ET";

const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
];

let body = header;
const offsets = [0];

objects.forEach((object, index) => {
  offsets.push(Buffer.byteLength(body, "latin1"));
  body += `${index + 1} 0 obj\n${object}\nendobj\n`;
});

const xrefStart = Buffer.byteLength(body, "latin1");
const pad = (value) => String(value).padStart(10, "0");
let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (let i = 1; i <= objects.length; i += 1) {
  xref += `${pad(offsets[i])} 00000 n \n`;
}

body += xref;
body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

const output = path.resolve("storage/valid-resume.pdf");
writeFileSync(output, body, "latin1");
console.log(output, body.length);
