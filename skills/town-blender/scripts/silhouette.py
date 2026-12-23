"""Measure existing RGBA renders only. Assumes same stance and orthographic framing."""
import argparse
import json
from PIL import Image
import numpy as np

def measure(path, threshold):
    with Image.open(path) as image:
        if 'A' not in image.getbands():
            raise ValueError(f'{path}: render with transparent film and alpha')
        alpha = np.asarray(image.getchannel('A'))
    mask = alpha >= threshold
    y,x = np.nonzero(mask)
    if not len(x):
        raise ValueError(f'{path}: no visible subject')
    if mask.all():
        raise ValueError(f'{path}: opaque background, use transparent film')
    lo,hi = int(y.min()),int(y.max())
    left,right = int(x.min()),int(x.max())
    height = hi-lo+1
    widths = []
    for frac in range(5,100,10):
        row = mask[lo+round((height-1)*frac/100)]
        occupied = np.nonzero(row)[0]
        widths.append(round((int(occupied[-1]-occupied[0])+1)/height,4) if len(occupied) else 0)
    margin = [left,lo,mask.shape[1]-right-1,mask.shape[0]-hi-1]
    return dict(file=str(path),canvas_wh=list(mask.shape[::-1]),width_px=right-left+1,height_px=height,
                margin_ltrb_px=margin, touches_edge=min(margin)==0,
                occupied_px=int(len(x)), width_over_height_at_05_to_95_pct=widths)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('views',nargs='+')
    parser.add_argument('--threshold',type=int,default=128)
    parser.add_argument('--tolerance',type=float,default=0.01)
    args=parser.parse_args()
    if not 1<=args.threshold<=255 or not 0<=args.tolerance<=1:
        parser.error('threshold 1..255 and tolerance 0..1 required')
    views=[measure(path,args.threshold) for path in args.views]
    if any(v['canvas_wh']!=views[0]['canvas_wh'] for v in views):
        parser.error('compare views at matching resolutions')
    heights=[view['height_px'] for view in views]
    delta=(max(heights)-min(heights))/max(heights)
    print(json.dumps(dict(views=views,height_spread=delta),indent=2))
    raise SystemExit(int(delta>args.tolerance or any(v['touches_edge'] for v in views)))
