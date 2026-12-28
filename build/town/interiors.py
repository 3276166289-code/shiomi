def interiors(town):
    def read(file):
        return (town/file).read_text("utf-8-sig")
    source=read("rooms_v4/room_content.js")
    mark="return {root,blocks,groups:"
    assert source.count(mark)==1
    code="group=opts.duplex&&[8,9,10].includes(id)?furniture:root; const detailAction=registerDetails(root);\n"
    for area in ("homes","af","gl"):
        code+=read(f"details_{area}.js")+"\n"
    return source.replace(mark,code+mark)+"""
function registerDetails(host){
  const actions=host.roomActions=[];
  return (label,run)=>actions.push({label,run});
}
"""+read("details_main.js")+"\n"
