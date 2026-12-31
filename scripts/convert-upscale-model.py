# Rifà models/realesr-general-x4v3.onnx dai pesi ufficiali (release v0.2.5.0 di xinntao/Real-ESRGAN, BSD-3):
#   python scripts/convert-upscale-model.py realesr-general-x4v3.pth models/realesr-general-x4v3.onnx realesr-general-wdn-x4v3.pth 0.5
# Servono torch e onnx. 0.5 = pulizia media, scelta dall'utente.
import sys, torch
from torch import nn
from torch.nn import functional as F

class Net(nn.Module):
    def __init__(s, feat=64, n=32, scale=4):
        super().__init__()
        s.scale = scale
        s.body = nn.ModuleList([nn.Conv2d(3, feat, 3, 1, 1), nn.PReLU(feat)])
        for _ in range(n):
            s.body += [nn.Conv2d(feat, feat, 3, 1, 1), nn.PReLU(feat)]
        s.body.append(nn.Conv2d(feat, 3 * scale * scale, 3, 1, 1))
    def forward(s, x):
        y = x
        for layer in s.body:
            y = layer(y)
        return F.pixel_shuffle(y, s.scale) + F.interpolate(x, scale_factor=s.scale, mode='nearest')

net = Net().eval()
load = lambda f: torch.load(f, weights_only=True, map_location='cpu')['params']
w = load(sys.argv[1])
if len(sys.argv) > 3:  # mix con la variante wdn: forza 1 = solo generale, 0 = solo wdn
    wdn, k = load(sys.argv[3]), float(sys.argv[4])
    w = {n: k * w[n] + (1 - k) * wdn[n] for n in w}
net.load_state_dict(w)
torch.onnx.export(net, torch.zeros(1, 3, 64, 64), sys.argv[2], input_names=['input'], output_names=['output'],
                  dynamic_axes={'input': {2: 'h', 3: 'w'}, 'output': {2: 'out_h', 3: 'out_w'}}, opset_version=17, dynamo=False)
