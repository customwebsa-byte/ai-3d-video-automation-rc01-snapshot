"""Inspect GGUF headers, including encoded tensor types, without loading weights into memory."""
import collections,json,struct,sys
from pathlib import Path
formats={0:"B",1:"b",2:"H",3:"h",4:"I",5:"i",6:"f",7:"?",10:"Q",11:"q",12:"d"}
def inspect(path):
    with path.open("rb") as stream:
        def unpack(fmt):return struct.unpack("<"+fmt,stream.read(struct.calcsize("<"+fmt)))[0]
        def string():return stream.read(unpack("Q")).decode("utf-8",errors="replace")
        def value(kind):
            if kind==8:return string()
            if kind==9:
                item,count=unpack("I"),unpack("Q")
                if item in formats:stream.seek(count*struct.calcsize("<"+formats[item]),1)
                else:
                    for _ in range(count):value(item)
                return {"elements":count,"type":item}
            return unpack(formats[kind])
        assert stream.read(4)==b"GGUF"
        version,total,keys=unpack("I"),unpack("Q"),unpack("Q")
        metadata={}
        for _ in range(keys):
            k=string();v=value(unpack("I"))
            if k.startswith("general.") or k in ("fish_speech.sample_rate",):metadata[k]=v
        types=collections.Counter()
        groups={}
        for _ in range(total):
            name=string()
            dims=[unpack("Q") for _ in range(unpack("I"))]
            dtype,offset=unpack("I"),unpack("Q")
            types[dtype]+=1
            section=name.split(".")[0]
            groups.setdefault(section,collections.Counter())[dtype]+=1
        return {"file":str(path),"bytes":path.stat().st_size,"version":version,"tensors":total,
                "metadata":metadata,"typeCounts":types,"typeCountsByPrefix":groups}
if __name__=="__main__":
    reports=[inspect(Path(p)) for p in sys.argv[1:]]
    print(json.dumps(reports,indent=2))
