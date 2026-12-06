Ext.define('Aubit4GLWeb.Commands.DumpScreen', {
extend: "Aubit4GLWeb.Commands.Base", 
statics: {
	isContextAware:false, 
	execute: function( currentApplication, d) {
	 console.log('DUMPSCREEN command received');
        
        // Modern approach using Screen Capture API
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
            navigator.mediaDevices.getDisplayMedia({ 
                video: { mediaSource: 'screen' } 
            })
            .then(stream => {
                const video = document.createElement('video');
                video.srcObject = stream;
                video.play();
                
                video.addEventListener('loadedmetadata', () => {
                    const canvas = document.createElement('canvas');
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(video, 0, 0);
                    
                    // Convert to blob and copy to clipboard
                    canvas.toBlob(blob => {
                        navigator.clipboard.write([
                            new ClipboardItem({ 'image/png': blob })
                        ]);
                        console.log('Screen captured to clipboard');
                    });
                    
                    // Stop the stream
                    stream.getTracks().forEach(track => track.stop());
                });
            })
            .catch(err => {
                console.error('Screen capture failed:', err);
            });
        }
    
	}
}
},
 function() {
	Aubit4GLWeb.Commands.register("DUMPSCREEN", this);
});