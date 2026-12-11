try {
        const res2 = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/raw/upload`, {
          method: "POST",
          body: manifestForm
        });
        const data2 = await res2.json();
        if (!data2.secure_url) {
          throw new Error(data2.error?.message || "erro desconhecido");
        }
        statusEl.innerHTML = `<span class="ok">Pronto! TV ${numero} atualizada. Pode fechar essa página.</span>`;
      } catch (e) {
        statusEl.innerHTML = `<span class="err">Vídeo enviado, mas houve erro ao atualizar o painel: ${e.message}</span>`;
      }