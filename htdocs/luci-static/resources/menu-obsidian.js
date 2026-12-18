'use strict';
'require baseclass';
'require ui';

return baseclass.extend({
	__init__() {
		ui.menu.load().then((tree) => this.render(tree));
	},

	render(tree) {
		let node = tree;
		let url = '';

		this.renderModeMenu(tree);

		if (L.env.dispatchpath.length >= 3) {
			for (var i = 0; i < 3 && node; i++) {
				node = node.children?.[L.env.dispatchpath[i]];
				url = url + (url ? '/' : '') + L.env.dispatchpath[i];
			}

			if (node)
				this.renderTabMenu(node, url);
		}
	},

	renderTabMenu(tree, url, level) {
		const container = document.querySelector('#tabmenu');
		const ul = E('ul', { 'class': 'tabs' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;

		children.forEach(child => {
			const isActive = (L.env.dispatchpath[3 + (level || 0)] == child.name);
			const activeClass = isActive ? ' active' : '';
			const className = 'tabmenu-item-' + child.name + activeClass;

			ul.appendChild(E('li', { 'class': className }, [
				E('a', { 'href': L.url(url, child.name) }, [ _(child.title) ] )]));

			if (isActive)
				activeNode = child;
		});

		if (ul.children.length == 0)
			return E([]);

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(activeNode, url + '/' + activeNode.name, (level || 0) + 1);

		return ul;
	},

	renderMainMenu(tree, url) {
		const menu = document.getElementById('topmenu');
		const path = L.env.dispatchpath.length > 1 ? L.env.dispatchpath : L.env.requestpath;

		for (const section of ui.menu.getChildren(tree)) {
			const pages = ui.menu.getChildren(section);
			const active = section.name === path[1];
			const item = E('li', { 'data-section': section.name });

			if (active)
				item.classList.add('active');

			if (pages.length) {
				const list = E('ul');

				for (const page of pages) {
					const current = active && page.name === path[2];
					const link = E('a', { href: L.url(url, section.name, page.name) }, [ _(page.title) ]);
					if (current)
						link.setAttribute('aria-current', 'page');

					list.appendChild(E('li', { 'class': current ? 'active' : '' }, [ link ]));
				}

				item.appendChild(E('button', { type: 'button' }, [ _(section.title) ]));
				item.appendChild(list);
			}
			else {
				const link = E('a', { href: L.url(url, section.name) }, [ _(section.title) ]);
				if (active)
					link.setAttribute('aria-current', 'page');
				item.appendChild(link);
			}

			menu.appendChild(item);
		}

		menu.style.display = '';
		menu.dispatchEvent(new Event('obsidian-menu-ready'));
	},

	renderModeMenu(tree) {
		const ul = document.querySelector('#modemenu');
		const children = ui.menu.getChildren(tree);

		children.forEach((child, index) => {
			const isActive = L.env.requestpath.length
				? child.name === L.env.requestpath[0]
				: index === 0;

			ul.appendChild(E('li', { 'class': isActive ? 'active' : '' }, [
				E('a', { 'href': L.url(child.name) }, [ _(child.title) ])
			]));

			if (isActive)
				this.renderMainMenu(child, child.name);
		});

		if (ul.children.length > 1)
			ul.style.display = '';
	}
});
