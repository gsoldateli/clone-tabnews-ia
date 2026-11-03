import Script from "next/script";

export default function Home() {
  return (
    <>
      <canvas id="cv"></canvas>

      <div id="hud">
        <button id="btnFoto" className="hbtn">
          📷 <span className="long">Carregar Foto do Pescador</span>
          <span className="short">Foto</span>
        </button>
        <button id="btnAlbum" className="hbtn">
          📒 <span className="long">Coleção</span> <b id="albCount">0/12</b>
        </button>
        <button id="btnSom" className="hbtn" aria-label="Som">
          🔊
        </button>
      </div>
      <input type="file" id="fileIn" accept="image/*" hidden />

      <div id="hint"></div>
      <div id="big"></div>
      <div id="fx"></div>

      <button id="puxar" aria-label="Puxar">
        <span className="pi">🎣</span>
        <span>PUXAR!</span>
        <span id="pbar">
          <i></i>
        </span>
      </button>

      {/* Cartão do que foi pescado */}
      <div id="card" className="hidden">
        <div className="ctop">VOCÊ PESCOU...</div>
        <div id="cnew">NOVO! ⭐</div>
        <canvas id="ccv"></canvas>
        <h2 id="cname"></h2>
        <p id="cmsg"></p>
        <div id="cstars"></div>
        <button id="cbtn" className="bigbtn">
          🎣 Pescar de novo!
        </button>
      </div>

      {/* Álbum */}
      <div id="album" className="modal hidden">
        <div className="mbox">
          <h2>📒 Coleção de Peças Engraçadas</h2>
          <div id="aprog"></div>
          <div className="meter">
            <i id="ameter"></i>
          </div>
          <div id="agrid"></div>
          <button id="aclose" className="bigbtn">
            Voltar a pescar! 🎣
          </button>
        </div>
      </div>

      {/* Ajustar foto */}
      <div id="fotoModal" className="modal hidden">
        <div className="mbox">
          <h2>📷 Ajuste o rosto do pescador</h2>
          <div style={{ fontWeight: 600 }}>
            Arraste a foto para o rosto ficar dentro do círculo
          </div>
          <canvas id="prev"></canvas>
          <div>
            🔍{" "}
            <input
              id="zoom"
              type="range"
              min="1"
              max="4"
              step="0.01"
              defaultValue="1"
            />
          </div>
          <div className="row">
            <button id="fotoOk" className="bigbtn">
              Pronto! 😄
            </button>
            <button id="fotoOutra" className="bigbtn yellow">
              Outra foto
            </button>
          </div>
          <div className="row">
            <button id="fotoRemover" className="bigbtn gray">
              Usar rosto desenhado
            </button>
            <button id="fotoCancel" className="bigbtn gray">
              Cancelar
            </button>
          </div>
        </div>
      </div>

      {/* Tela inicial */}
      <div id="start" className="modal">
        <div className="mbox">
          <div className="bob">🎣</div>
          <div className="logo">
            PESCARIA <span>MxxALUCA222!</span>
          </div>
          <div style={{ fontSize: 19, fontWeight: 600 }}>
            Toque na água para joxxgar o anzol.
            <br />
            Quando algo morder, aperte <b>PUXAR!</b>
          </div>
          <div className="col">
            <button id="startGo" className="bigbtn">
              ▶ JOGAR!
            </button>
            <button id="startFoto" className="bigbtn yellow">
              📷 Colocar foto do pescador
            </button>
          </div>
        </div>
      </div>

      <Script src="/game.js" />
    </>
  );
}
