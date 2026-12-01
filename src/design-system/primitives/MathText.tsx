import katex from 'katex'
import 'katex/dist/katex.min.css'
export default function MathText({tex}:{tex:string}){return <span dangerouslySetInnerHTML={{__html:katex.renderToString(tex,{throwOnError:false,trust:false,strict:'error',output:'htmlAndMathml'})}}/>}
