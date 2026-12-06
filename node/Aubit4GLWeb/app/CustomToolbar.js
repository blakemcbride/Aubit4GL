Ext.define('Aubit4GLWeb.CustomToolbar', {

    extend: 'Ext.container.Container',
    alias: 'widget.scrollabletoolbar',

    baseCls: Ext.baseCSSPrefix + 'toolbar',
    cls: Ext.baseCSSPrefix + 'toolbar-default',
    customToolBar:true,
    layout: {
        type: 'hbox',
        align: 'middle'
    },
    autoScroll: true,
    scrollIncrement: 80,   // pixels per click
    height:'100%',
    defaultType: 'button',
    reserveScrollbar: true,
    defaultButtonUI: 'default-toolbar',
 defaults: {
                ui: 'default-toolbar'
            },
    initComponent: function () {
        var me = this;

        /*
        me.scrollCt = Ext.create('Ext.container.Container', {
            flex: 1,
            layout: {
                type: 'hbox',
                align: 'middle'
            },
            autoScroll: true,
            defaultType: me.defaultType,
            defaults: {
                ui: me.defaultButtonUI
            },
            items: me.initialConfig.items || []
        });
*/
        /*
        me.leftBtn = Ext.create('Ext.button.Button', {
            text: '«',
            ui: me.defaultButtonUI,
            hidden: true,
            handler: function () { me.scrollBy(-me.scrollIncrement); }
        });

        me.rightBtn = Ext.create('Ext.button.Button', {
            text: '»',
            ui: me.defaultButtonUI,
            hidden: true,
            handler: function () { me.scrollBy(me.scrollIncrement); }
        });
*/
        //me.items = [me.leftBtn, me.scrollCt, me.rightBtn];
        //me.items = [ me.scrollCt];

        me.callParent(arguments);

        //me.on('afterrender', me.checkOverflow, me);
        //me.on('resize', me.checkOverflow, me);
    },

    scrollBy: function (delta) {
        var dom = this.scrollCt.getEl().dom;
        dom.scrollLeft += delta;
        this.checkOverflow();
    },

    checkOverflow: function () {
        return;
        var dom = this.scrollCt.getEl().dom;
        if (!dom) return;

        var overflow = dom.scrollWidth > dom.clientWidth;

        this.leftBtn.setVisible(overflow && dom.scrollLeft > 0);
        this.rightBtn.setVisible(
            overflow && (dom.scrollLeft + dom.clientWidth < dom.scrollWidth)
        );
    }
});
