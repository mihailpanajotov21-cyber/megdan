"""Чете изходните записи от src/ (с ffmpeg)"""
import os,subprocess,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))
def rd(k,sr=24000):
    r=subprocess.run(['ffmpeg','-v','error','-i',f'{HERE}/src/{k}.flac','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout;return np.frombuffer(r,'<f4').astype('d')
