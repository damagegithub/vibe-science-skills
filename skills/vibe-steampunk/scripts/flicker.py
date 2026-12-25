"""Compare the decoded render to an optional previous MP4, in grayscale."""
import subprocess as sp, sys, json, math
from pathlib import Path
import numpy as np
def measure(src):
    p=sp.Popen(['ffmpeg','-v','error','-xerror','-i',str(src),'-vf','format=gray','-pix_fmt','gray','-f','rawvideo','-'],stdout=sp.PIPE)
    means=[];bore=[];patches={'boiler':[],'table':[],'wall':[]}
    for n in range(300):
        frame=np.frombuffer(p.stdout.read(1080*1080),np.uint8).reshape(1080,1080)
        means.append(float(frame.mean()))
        if 96<=n<106:
            bore.append(float(frame[448:647,315:592].mean()))
        if n<30:
            for key,roi in [('boiler',frame[294:434,407:509]),('table',frame[781:905,71:935]),('wall',frame[6:173,564:900])]:
                patches[key].append(roi.copy())
    assert p.stdout.read()==b'' and p.wait()==0
    d=np.abs(np.diff(means))
    changes={}
    for k in range(1,9):
        i=math.ceil((k*math.pi-.42)*30/2.69)
        changes[i]=round(float(d[i-1]),4)
    result=dict(peak_frame_mean_delta=round(float(d.max()),4),stroke_reversals_delta=changes,
        bore_mean_values_96_105=[round(v,3) for v in bore],
        bore_peak_mean_delta=round(float(np.max(abs(np.diff(bore)))),4),
        first_30_mean_pixel_second_difference={name:round(float(np.mean(np.abs(np.diff(np.stack(v).astype(np.float32),2,axis=0)))),4) for name,v in patches.items()})
    return result
if __name__=='__main__':
    output={'current':measure('clip.mp4')}
    if len(sys.argv)>1:
        output['previous']=measure(sys.argv[1])
        assert output['current']['bore_peak_mean_delta']<output['previous']['bore_peak_mean_delta']*.15
    assert output['current']['bore_peak_mean_delta']<9
    print(output)
    Path('stability.json').write_text(json.dumps(output,indent=2))
