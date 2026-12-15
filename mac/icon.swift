import AppKit
let dir=URL(fileURLWithPath:CommandLine.arguments[1])
for n in [16,32,128,256,512] {
    for scale in [1,2] {
        let w=n*scale
        let bmp=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:w,pixelsHigh:w,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
        NSGraphicsContext.saveGraphicsState()
        let context=NSGraphicsContext(bitmapImageRep:bmp)!
        NSGraphicsContext.current=context
        let ctx=context.cgContext
        let factor=CGFloat(w)/1024
        ctx.scaleBy(x:factor,y:factor)
        let path=NSBezierPath(roundedRect:NSRect(x:91,y:91,width:842,height:842),xRadius:196,yRadius:196)
        NSGradient(starting:NSColor(red:0.11,green:0.29,blue:0.25,alpha:1),ending:NSColor(red:0.2,green:0.48,blue:0.38,alpha:1))!.draw(in:path,angle:80)
        NSColor(red:1,green:0.78,blue:0.47,alpha:1).setFill()
        NSBezierPath(ovalIn:NSRect(x:421,y:598,width:182,height:182)).fill()
        NSColor(red:1,green:0.985,blue:0.91,alpha:1).setStroke()
        for d:CGFloat in [1,-1] {
            func p(_ x:CGFloat,_ y:CGFloat)->NSPoint {NSPoint(x:512+x*d,y:y)}
            let b=NSBezierPath()
            b.lineWidth=35;b.lineJoinStyle = .round;b.lineCapStyle = .round
            b.move(to:p(0,250))
            b.curve(to:p(264,357),controlPoint1:p(88,335),controlPoint2:p(177,353))
            b.line(to:p(264,626))
            b.curve(to:p(0,487),controlPoint1:p(128,617),controlPoint2:p(49,549))
            b.line(to:p(0,250))
            b.move(to:p(73,415))
            b.curve(to:p(180,503),controlPoint1:p(100,460),controlPoint2:p(141,491))
            b.stroke()
        }
        NSGraphicsContext.restoreGraphicsState()
        let name="icon_\(n)x\(n)"+(scale==1 ? "" : "@2x")+".png"
        try bmp.representation(using:.png,properties:[:])!.write(to:dir.appendingPathComponent(name))
    }
}
