// macOS only (osascript -l JavaScript): writes a QR code of the LAN URL to .lan-qr.png.
ObjC.import("AppKit");
ObjC.import("CoreImage");

function run([ip]) {
  const filter = $.CIFilter.filterWithName("CIQRCodeGenerator");
  filter.setValueForKey($(`https://${ip}:3000/`).dataUsingEncoding($.NSUTF8StringEncoding), "inputMessage");
  const code = filter.valueForKey("outputImage").imageByApplyingTransform($.CGAffineTransformMakeScale(12, 12));
  const size = code.extent.size.width;
  const white = $.CIImage.imageWithColor($.CIColor.colorWithRedGreenBlue(1, 1, 1))
    .imageByCroppingToRect($.CGRectMake(-48, -48, size + 96, size + 96));
  const bitmap = $.NSBitmapImageRep.alloc.initWithCIImage(code.imageByCompositingOverImage(white));
  bitmap.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({})).writeToFileAtomically(".lan-qr.png", true);
}
