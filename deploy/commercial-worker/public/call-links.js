(function () {
  function linkPhones(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var parent = node.parentElement;
      if (!parent || parent.closest('a,script,style,textarea,input,select,option,button,[contenteditable="true"]')) return;
      var text = node.nodeValue;
      var re = /(?:\+?1[\s.-]?)?\(?314\)?[\s.-]?919[\s.-]?7456/g;
      if (!re.test(text)) return;
      re.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var last = 0, match;
      while ((match = re.exec(text))) {
        frag.appendChild(document.createTextNode(text.slice(last, match.index)));
        var a = document.createElement('a');
        a.href = 'tel:+13149197456';
        a.textContent = '314-919-7456';
        frag.appendChild(a);
        last = match.index + match[0].length;
      }
      frag.appendChild(document.createTextNode(text.slice(last)));
      node.replaceWith(frag);
    });
  }
  function start() {
    linkPhones(document.body);
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; linkPhones(document.body); }, 0);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
