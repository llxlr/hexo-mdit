'use strict';

const assert = require('assert');
const MarkdownIt = require('markdown-it');
const attributes = require('markdown-it-attrs');
const ins = require('markdown-it-ins');
const hint = require('../lib/renderer/markdown-it-hint');

function createRenderer() {
    return new MarkdownIt({ html: true })
        .use(attributes)
        .use(ins)
        .use(hint);
}

function render(source) {
    return createRenderer().render(source).trim();
}

assert.strictEqual(
    render('++正文++{.hint title="提示内容"}'),
    '<p><ins class="hint" data-hint="提示内容" tabindex="0">正文</ins></p>'
);

assert.strictEqual(
    render('++正文++{.hint data-hint="提示内容" title="旧提示"}'),
    '<p><ins class="hint" data-hint="提示内容" tabindex="0">正文</ins></p>'
);

assert.strictEqual(
    render('++正文++{.hint}'),
    '<p><ins class="hint" data-hint="正文" tabindex="0">正文</ins></p>'
);

assert.strictEqual(
    render('++**加粗** 正文++{.hint .wavy title="提示"}'),
    '<p><ins class="hint wavy" data-hint="提示" tabindex="0"><strong>加粗</strong> 正文</ins></p>'
);

assert.strictEqual(
    render('++普通插入++'),
    '<p><ins>普通插入</ins></p>'
);

assert.strictEqual(
    render('++外层 ++内层++{.hint title="内"} 外层++{.hint title="外"}'),
    '<p><ins class="hint" data-hint="外" tabindex="0">外层 <ins class="hint" data-hint="内" tabindex="0">内层</ins> 外层</ins></p>'
);

assert.strictEqual(
    render('++第一行\n第二行++{.hint}'),
    '<p><ins class="hint" data-hint="第一行\n第二行" tabindex="0">第一行\n第二行</ins></p>'
);

console.log('markdown-it-hint tests passed');
