const fs = require('fs');
const path = require('path');

const dashDir = path.join(__dirname, 'app/dashboard');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        let filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(filePath));
        } else if (filePath.endsWith('.tsx')) {
            results.push(filePath);
        }
    });
    return results;
}

const files = walk(dashDir);

files.forEach(file => {
    // Skip layout.tsx since we did that manually already
    if (file.includes('layout.tsx')) return;

    let content = fs.readFileSync(file, 'utf8');

    // 1. Text Colors
    // Find text-[#FAFAFA] and replace with text-[#0A0A0A] dark:text-[#FAFAFA]
    content = content.replace(/text-\[#FAFAFA\](\/(?:[0-9]+|\[[0-9.]+\]))?/g, 'text-[#0A0A0A]$1 dark:text-[#FAFAFA]$1');

    // 2. Border Colors
    // Find border-[#FAFAFA]/10 and replace with border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10
    content = content.replace(/border-\[#FAFAFA\](\/(?:[0-9]+|\[[0-9.]+\]))?/g, 'border-[#0A0A0A]$1 dark:border-[#FAFAFA]$1');

    // 3. Background Colors Hover/States
    // Find bg-[#FAFAFA]/5 and replace with bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/5
    content = content.replace(/bg-\[#FAFAFA\]\/5/g, 'bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/5');
    // If there's any direct bg-[#FAFAFA] (unlikely except in menu, but we skipped layout)
    content = content.replace(/bg-\[#FAFAFA\](?![\w/])/g, 'bg-[#EBE8E2] dark:bg-[#FAFAFA]');

    fs.writeFileSync(file, content, 'utf8');
    console.log(`Responsive Theme applied to ${file}`);
});
