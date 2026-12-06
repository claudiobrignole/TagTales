function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[char] || char;
  });
}

export function renderEmailTemplate(
  templateName: string,
  preferredLanguage: string | undefined,
  raw: Record<string, unknown>,
): { subject: string; html: string } | null {
  const lang = (preferredLanguage || "it").toLowerCase().slice(0, 2);
  const data = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, escapeHtml(value)]));
  const templates: Record<string, Record<string, { subject: string; html: string }>> = {
      welcome: {
        en: {
          subject: 'Welcome to Tag Tales!',
          html: `<p>Hello,</p><p>Welcome to Tag Tales! We are excited to have you on board.</p>`
        },
        it: {
          subject: 'Benvenuto su Tag Tales!',
          html: `<p>Ciao,</p><p>Benvenuto su Tag Tales! Siamo felici di averti con noi.</p>`
        },
        de: {
          subject: 'Willkommen bei Tag Tales!',
          html: `<p>Hallo,</p><p>Willkommen bei Tag Tales! Wir freuen uns, Sie an Bord zu haben.</p>`
        },
        fr: {
          subject: 'Bienvenue sur Tag Tales !',
          html: `<p>Bonjour,</p><p>Bienvenue sur Tag Tales ! Nous sommes ravis de vous compter parmi nous.</p>`
        },
        es: {
          subject: '¡Bienvenido a Tag Tales!',
          html: `<p>Hola,</p><p>¡Bienvenido a Tag Tales! Estamos emocionados de tenerte a bordo.</p>`
        }
      },
      artwork_approved: {
        en: {
          subject: 'Artwork Approved',
          html: `<p>Your artwork "${data.artworkTitle}" has been approved.</p>`
        },
        it: {
          subject: 'Opera Approvata',
          html: `<p>La tua opera "${data.artworkTitle}" è stata approvata.</p>`
        },
        de: {
          subject: 'Kunstwerk genehmigt',
          html: `<p>Ihr Kunstwerk "${data.artworkTitle}" wurde genehmigt.</p>`
        },
        fr: {
          subject: 'Œuvre approuvée',
          html: `<p>Votre œuvre "${data.artworkTitle}" a été approuvée.</p>`
        },
        es: {
          subject: 'Obra Aprobada',
          html: `<p>Tu obra "${data.artworkTitle}" ha sido aprobada.</p>`
        }
      },
      artwork_rejected: {
        en: {
          subject: 'Artwork Rejected',
          html: `<p>Your artwork "${data.artworkTitle}" has been rejected.</p><p>Reason: ${data.reason}</p>`
        },
        it: {
          subject: 'Opera Rifiutata',
          html: `<p>La tua opera "${data.artworkTitle}" è stata rifiutata.</p><p>Motivo: ${data.reason}</p>`
        },
        de: {
          subject: 'Kunstwerk abgelehnt',
          html: `<p>Ihr Kunstwerk "${data.artworkTitle}" wurde abgelehnt.</p><p>Grund: ${data.reason}</p>`
        },
        fr: {
          subject: 'Œuvre rejetée',
          html: `<p>Votre œuvre "${data.artworkTitle}" a été rejetée.</p><p>Raison : ${data.reason}</p>`
        },
        es: {
          subject: 'Obra Rechazada',
          html: `<p>Tu obra "${data.artworkTitle}" ha sido rechazada.</p><p>Razón: ${data.reason}</p>`
        }
      },
      new_contract: {
        en: {
          subject: 'New Contract to Sign',
          html: `<p>You have a new contract to sign for "${data.contractTitle}". Please log in to your dashboard to review and sign it.</p>`
        },
        it: {
          subject: 'Nuovo Contratto da Firmare',
          html: `<p>Hai un nuovo contratto da firmare per "${data.contractTitle}". Accedi alla tua dashboard per esaminarlo e firmarlo.</p>`
        },
        de: {
          subject: 'Neuer Vertrag zur Unterzeichnung',
          html: `<p>Sie haben einen neuen Vertrag für "${data.contractTitle}" zur Unterzeichnung. Bitte loggen Sie sich in Ihr Dashboard ein, um ihn zu überprüfen und zu unterschreiben.</p>`
        },
        fr: {
          subject: 'Nouveau contrat à signer',
          html: `<p>Vous avez un nouveau contrat à signer pour "${data.contractTitle}". Veuillez vous connecter à votre tableau de bord pour l'examiner et le signer.</p>`
        },
        es: {
          subject: 'Nuevo Contrato para Firmar',
          html: `<p>Tienes un nuevo contrato para firmar por "${data.contractTitle}". Inicia sesión en tu panel para revisarlo y firmarlo.</p>`
        }
      },
      payout_request: {
        en: {
          subject: 'New Payout Request',
          html: `<p>A new payout request of ${data.amount} has been received from ${data.artistName} (${data.artistEmail}).</p>`
        },
        it: {
          subject: 'Nuova Richiesta di Pagamento',
          html: `<p>È stata ricevuta una nuova richiesta di pagamento di ${data.amount} da ${data.artistName} (${data.artistEmail}).</p>`
        },
        de: {
          subject: 'Neue Auszahlungsanfrage',
          html: `<p>Eine neue Auszahlungsanfrage über ${data.amount} wurde von ${data.artistName} (${data.artistEmail}) empfangen.</p>`
        },
        fr: {
          subject: 'Nouvelle demande de paiement',
          html: `<p>Une nouvelle demande de paiement de ${data.amount} a été reçue de ${data.artistName} (${data.artistEmail}).</p>`
        },
        es: {
          subject: 'Nueva Solicitud de Pago',
          html: `<p>Se ha recibido una nueva solicitud de pago de ${data.amount} de ${data.artistName} (${data.artistEmail}).</p>`
        }
      },
      payout_paid: {
        en: {
          subject: 'Payout Processed',
          html: `<p>Your payout request of ${data.amount} has been marked as paid.</p>`
        },
        it: {
          subject: 'Pagamento Elaborato',
          html: `<p>La tua richiesta di pagamento di ${data.amount} è stata contrassegnata come pagata.</p>`
        },
        de: {
          subject: 'Auszahlung verarbeitet',
          html: `<p>Ihre Auszahlungsanfrage über ${data.amount} wurde als bezahlt markiert.</p>`
        },
        fr: {
          subject: 'Paiement traité',
          html: `<p>Votre demande de paiement de ${data.amount} a été marquée comme payée.</p>`
        },
        es: {
          subject: 'Pago Procesado',
          html: `<p>Tu solicitud de pago de ${data.amount} ha sido marcada como pagada.</p>`
        }
      },
      admin_new_register: {
        en: {
          subject: 'New User Registration - Tag Tales Gallery',
          html: `<p>Hello Claudio,</p>
                 <p>A new user has just registered on Tag Tales Gallery.</p>
                 <p><strong>Email:</strong> ${data.email}</p>
                 <p><strong>UserID:</strong> ${data.userId}</p>
                 <br/><p>Best regards,<br/>Tag Tales Automation</p>`
        },
        it: {
          subject: 'Nuova Registrazione Utente - Tag Tales Gallery',
          html: `<p>Ciao Claudio,</p>
                 <p>Un nuovo utente si è appena registrato su Tag Tales Gallery.</p>
                 <p><strong>Email:</strong> ${data.email}</p>
                 <p><strong>ID Utente (UID):</strong> ${data.userId}</p>
                 <br/><p>Un cordiale saluto,<br/>Tag Tales Automation</p>`
        }
      },
      chat_message_received: {
        en: {
          subject: 'New Chat Message Received - Tag Tales Gallery',
          html: `<p>Hello Claudio,</p>
                 <p>You have received a new chat message from the writer <strong>${data.senderName}</strong>:</p>
                 <blockquote style="border-left: 4px solid #FF4F00; padding-left: 12px; margin: 15px 0; color: #333; font-style: italic; background-color: #F8F6F3; padding-top: 8px; padding-bottom: 8px;">
                   ${data.messageText}
                 </blockquote>
                 <p><a href="https://tagtalesgallery.com/app/admin?chat=${data.writerId}" style="color: #FF4F00; font-weight: bold; text-decoration: underline;">Click here to view the chat and reply</a></p>
                 <br/><p>Best regards,<br/>Tag Tales Automation</p>`
        },
        it: {
          subject: 'Nuovo Messaggio in Chat - Tag Tales Gallery',
          html: `<p>Ciao Claudio,</p>
                 <p>Hai ricevuto un nuovo messaggio in chat dal writer <strong>${data.senderName}</strong>:</p>
                 <blockquote style="border-left: 4px solid #FF4F00; padding-left: 12px; margin: 15px 0; color: #333; font-style: italic; background-color: #F8F6F3; padding-top: 8px; padding-bottom: 8px;">
                   ${data.messageText}
                 </blockquote>
                 <p><a href="https://tagtalesgallery.com/app/admin?chat=${data.writerId}" style="color: #FF4F00; font-weight: bold; text-decoration: underline;">Clicca qui per visualizzare la chat e rispondere</a></p>
                 <br/><p>Un cordiale saluto,<br/>Tag Tales Automation</p>`
        }
      },
      new_media_link: {
        en: {
          subject: "New upload link",
          html: `<p>A drive link is ready for "${data.title}".</p>`,
        },
        it: {
          subject: "Nuovo link di caricamento",
          html: `<p>È pronto un link Drive per "${data.title}".</p>`,
        },
      },
      mostra_pubblicata: {
        it: { subject: `La tua mostra è online: ${data.titolo}`, html: `<p>Ciao,</p><p>la mostra <strong>${data.titolo}</strong> è stata approvata ed è online su Tag Tales Gallery. Sigillo "Fatto a mano": ${data.sigillo}.</p><p><a href="${data.link}">Guarda la mostra</a></p><p>Ricordati di annunciarla con almeno un post e una storia.</p><p>Tag Tales Gallery</p>` },
        en: { subject: `Your show is online: ${data.titolo}`, html: `<p>Hi,</p><p>the show <strong>${data.titolo}</strong> has been approved and is online on Tag Tales Gallery. "Handmade" seal: ${data.sigillo}.</p><p><a href="${data.link}">See the show</a></p><p>Remember to announce it with at least one post and one story.</p><p>Tag Tales Gallery</p>` },
        fr: { subject: `Ton exposition est en ligne : ${data.titolo}`, html: `<p>Salut,</p><p>l'exposition <strong>${data.titolo}</strong> a été approuvée et elle est en ligne sur Tag Tales Gallery. Sceau « Fait main » : ${data.sigillo}.</p><p><a href="${data.link}">Voir l'exposition</a></p><p>Pense à l'annoncer avec au moins un post et une story.</p><p>Tag Tales Gallery</p>` },
        de: { subject: `Deine Ausstellung ist online: ${data.titolo}`, html: `<p>Hallo,</p><p>die Ausstellung <strong>${data.titolo}</strong> wurde genehmigt und ist auf Tag Tales Gallery online. Siegel „Handgemacht“: ${data.sigillo}.</p><p><a href="${data.link}">Ausstellung ansehen</a></p><p>Denk daran, sie mit mindestens einem Post und einer Story anzukündigen.</p><p>Tag Tales Gallery</p>` },
        es: { subject: `Tu exposición está online: ${data.titolo}`, html: `<p>Hola:</p><p>la exposición <strong>${data.titolo}</strong> ha sido aprobada y ya está online en Tag Tales Gallery. Sello «Hecho a mano»: ${data.sigillo}.</p><p><a href="${data.link}">Ver la exposición</a></p><p>Recuerda anunciarla con al menos un post y una historia.</p><p>Tag Tales Gallery</p>` },
      },
      mostra_da_correggere: {
        it: { subject: `Mostra da correggere: ${data.titolo}`, html: `<p>Ciao,</p><p>prima di pubblicare la mostra <strong>${data.titolo}</strong> serve qualche correzione:</p><p>${data.motivo}</p><p>La trovi di nuovo in bozza nella tua area riservata: correggi e inviala di nuovo.</p><p>Tag Tales Gallery</p>` },
        en: { subject: `Show to fix: ${data.titolo}`, html: `<p>Hi,</p><p>before publishing the show <strong>${data.titolo}</strong> a few changes are needed:</p><p>${data.motivo}</p><p>It is back in draft in your private area: fix it and send it again.</p><p>Tag Tales Gallery</p>` },
        fr: { subject: `Exposition à corriger : ${data.titolo}`, html: `<p>Salut,</p><p>avant de publier l'exposition <strong>${data.titolo}</strong>, quelques corrections sont nécessaires :</p><p>${data.motivo}</p><p>Elle est de nouveau en brouillon dans ton espace : corrige-la et renvoie-la.</p><p>Tag Tales Gallery</p>` },
        de: { subject: `Ausstellung zu korrigieren: ${data.titolo}`, html: `<p>Hallo,</p><p>bevor die Ausstellung <strong>${data.titolo}</strong> veröffentlicht wird, braucht es ein paar Korrekturen:</p><p>${data.motivo}</p><p>Sie ist wieder als Entwurf in deinem Bereich: korrigiere sie und schick sie erneut.</p><p>Tag Tales Gallery</p>` },
        es: { subject: `Exposición para corregir: ${data.titolo}`, html: `<p>Hola:</p><p>antes de publicar la exposición <strong>${data.titolo}</strong> hacen falta algunas correcciones:</p><p>${data.motivo}</p><p>Vuelve a estar en borrador en tu área: corrígela y envíala de nuevo.</p><p>Tag Tales Gallery</p>` },
      },
      original_request: {
        en: {
          subject: "Original work enquiry",
          html: `<p>${data.name} (${data.email}) asks about an original work.</p><p>${data.message}</p>`,
        },
        it: {
          subject: "Richiesta su un'opera originale",
          html: `<p>${data.name} (${data.email}) chiede informazioni su un'opera originale.</p><p>${data.message}</p>`,
        },
        fr: {
          subject: "Demande sur une œuvre originale",
          html: `<p>${data.name} (${data.email}) demande des informations sur une œuvre originale.</p><p>${data.message}</p>`,
        },
        de: {
          subject: "Anfrage zu einem Originalwerk",
          html: `<p>${data.name} (${data.email}) fragt nach einem Originalwerk.</p><p>${data.message}</p>`,
        },
        es: {
          subject: "Consulta sobre una obra original",
          html: `<p>${data.name} (${data.email}) pide información sobre una obra original.</p><p>${data.message}</p>`,
        },
      },
      public_contact_message: {
        en: {
          subject: 'New Public Contact Message - Tag Tales Gallery',
          html: `<p>Hello Claudio,</p>
                 <p>You received a new message from the contact form on your website:</p>
                 <p><strong>Sender Name:</strong> ${data.name}</p>
                 <p><strong>Sender Email:</strong> ${data.email}</p>
                 <p><strong>Message:</strong></p>
                 <blockquote style="border-left: 4px solid #FF4F00; padding-left: 12px; margin: 15px 0; color: #333; background-color: #F8F6F3; padding-top: 8px; padding-bottom: 8px; white-space: pre-wrap;">
                   ${data.message}
                 </blockquote>
                 <br/><p>Best regards,<br/>Tag Tales Automation</p>`
        },
        it: {
          subject: 'Nuovo Messaggio dal Modulo Contatti - Tag Tales Gallery',
          html: `<p>Ciao Claudio,</p>
                 <p>Hai ricevuto un nuovo messaggio compilato tramite il modulo contatti del tuo sito:</p>
                 <p><strong>Nome mittente:</strong> ${data.name}</p>
                 <p><strong>Email mittente:</strong> ${data.email}</p>
                 <p><strong>Messaggio:</strong></p>
                 <blockquote style="border-left: 4px solid #FF4F00; padding-left: 12px; margin: 15px 0; color: #333; background-color: #F8F6F3; padding-top: 8px; padding-bottom: 8px; white-space: pre-wrap;">
                   ${data.message}
                 </blockquote>
                 <br/><p>Un cordiale saluto,<br/>Tag Tales Automation</p>`
        }
      }
    };

  return templates[templateName]?.[lang] || templates[templateName]?.en || null;
}
