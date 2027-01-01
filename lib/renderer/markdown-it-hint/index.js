'use strict';

function getAttr(token, name) {
    const attr = (token.attrs || []).find(([key]) => key === name);
    return attr ? attr[1] : null;
}

function setAttr(token, name, value) {
    const attr = (token.attrs || []).find(([key]) => key === name);
    if (attr) {
        attr[1] = String(value);
        return;
    }
    if (!token.attrs) token.attrs = [];
    token.attrs.push([name, String(value)]);
}

function removeAttr(token, name) {
    if (!token.attrs) return;
    token.attrs = token.attrs.filter(([key]) => key !== name);
}

function hasClass(token, className) {
    const classes = getAttr(token, 'class');
    return Boolean(classes && classes.split(/\s+/).includes(className));
}

/**
 * Derive the default hint text from the inline content between the opening
 * and closing `ins` tokens. Explicit `data-hint` / `title` attributes take
 * precedence in the caller.
 */
function collectPlainText(token) {
    if (!token) return '';

    if (token.type === 'softbreak' || token.type === 'hardbreak') {
        return '\n';
    }

    if (token.children && token.children.length) {
        return token.children.map(collectPlainText).join('');
    }

    if (
        token.type === 'text' ||
        token.type === 'code_inline' ||
        token.type === 'math_inline' ||
        token.type === 'image'
    ) {
        return token.content || '';
    }

    return '';
}

function collectTextBetween(tokens, openIndex, closeIndex) {
    let text = '';
    for (let i = openIndex + 1; i < closeIndex; i++) {
        text += collectPlainText(tokens[i]);
    }
    return text.trim();
}

function processTokens(tokens, config) {
    const stack = [];

    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];

        if (token.type === 'ins_open') {
            stack.push(i);
            continue;
        }

        if (token.type === 'ins_close') {
            const openIndex = stack.pop();
            if (openIndex === undefined) continue;

            const opening = tokens[openIndex];
            if (!hasClass(opening, config.className)) continue;

            const dataHint = getAttr(opening, 'data-hint');
            const title = getAttr(opening, 'title');
            const hint = dataHint !== null
                ? dataHint
                : title !== null
                    ? title
                    : collectTextBetween(tokens, openIndex, i);

            // `title` is a convenient authoring attribute, while `data-hint`
            // is the single source consumed by the CSS tooltip. Removing
            // `title` avoids showing the browser's native tooltip as well.
            if (title !== null) removeAttr(opening, 'title');
            setAttr(opening, 'data-hint', hint);

            if (config.tabIndex !== false && getAttr(opening, 'tabindex') === null) {
                setAttr(opening, 'tabindex', config.tabIndex);
            }
            continue;
        }

        if (token.children && token.children.length) {
            processTokens(token.children, config);
        }
    }
}

/**
 * Built-in markdown-it hint plugin.
 *
 * Syntax:
 *   ++body text++{.hint title="hint text"}
 *   ++body text++{.hint data-hint="hint text"}
 *   ++body text++{.hint}
 *
 * Relies on markdown-it-ins for `++...++` and markdown-it-attrs for `{...}`.
 * The core rule runs immediately before `linkify`, after `curly_attributes`,
 * so the attributes are already attached to the opening `ins` token.
 */
module.exports = function markdownItHint(md, options) {
    const config = Object.assign({
        className: 'hint',
        tabIndex: 0
    }, options || {});

    md.core.ruler.before('linkify', 'hint', state => {
        processTokens(state.tokens, config);
    });
};
