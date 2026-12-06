Ext.define('Aubit4GLWeb.Store.Applications', {
    extend: 'Ext.data.Store',
    model: 'Aubit4GLWeb.Model.Applications',
    proxy: {
        type: 'ajax',
        url: 'services/applications',
        reader: {
            type: 'json',
          //  rootProperty: '', // Adjust if your JSON structure requires a root property
//            root: '' // Adjust if your JSON structure requires a root property
        }
    },
    autoLoad: false
});

