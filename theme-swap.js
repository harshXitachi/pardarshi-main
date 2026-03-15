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
    let content = fs.readFileSync(file, 'utf8');

    // Safety check - avoid re-swapping if already done
    if (content.includes('#09090B')) return;

    // We want #EBE8E2 -> #09090B (Background)
    // We want #0A0A0A -> #FAFAFA (Text)

    // Intermediate replacements
    content = content.replace(/#EBE8E2/g, '__TEMP_BG__');
    content = content.replace(/#0A0A0A/g, '__TEMP_FG__');

    // Final Output Colors
    content = content.replace(/__TEMP_BG__/g, '#09090B');
    content = content.replace(/__TEMP_FG__/g, '#FAFAFA');

    // Opacity fixes for dark mode 
    // border-[#FAFAFA]/10 looks better than /20 in dark mode
    content = content.replace(/border-\[#FAFAFA\]\/20/g, 'border-[#FAFAFA]/10');
    content = content.replace(/border-\[#FAFAFA\]\/10/g, 'border-[#FAFAFA]/10');
    // For backgrounds
    content = content.replace(/bg-\[#FAFAFA\]\/\[0\.02\]/g, 'bg-[#FAFAFA]/5');
    content = content.replace(/bg-\[#FAFAFA\]\/5/g, 'bg-[#FAFAFA]/5');

    // Add gliding animation to lists (UX Improvement)
    content = content.replace(/group-hover:text-(#0D7C66)/g, 'group-hover:translate-x-3 group-hover:text-$1');
    content = content.replace(/transition-colors/g, 'transition-all duration-500 ease-out');

    // Refine Typography (UX improvements)
    content = content.replace(/tracking-\[-0\.04em\]/g, 'tracking-[-0.05em]');
    content = content.replace(/tracking-\[0\.2em\]/g, 'tracking-[0.25em]');

    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
});
