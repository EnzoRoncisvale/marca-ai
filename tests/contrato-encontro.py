"""Contrato executável com identidades fictícias. Sem rede, autenticação ou banco."""
import unittest
from dataclasses import dataclass, field


@dataclass
class Encontro:
    quadra: str
    periodo: str
    participantes: set[str] = field(default_factory=set)
    mensagens: list[tuple[str, str]] = field(default_factory=list)

    def abrir(self, pessoa):
        if pessoa not in self.participantes:
            raise PermissionError
        return tuple(self.mensagens)

    def enviar(self, pessoa, texto):
        self.abrir(pessoa)
        if not texto.strip():
            raise ValueError
        self.mensagens.append((pessoa, texto.strip()))


class Contrato(unittest.TestCase):
    def test_conversa_restrita_ao_encontro(self):
        grupo = Encontro("df-ipedf-2129", "hoje à tarde")
        outro = Encontro(grupo.quadra, "amanhã cedo")
        grupo.participantes.update(["A", "B", "A"])
        self.assertEqual(len(grupo.participantes), 2)
        outro.participantes.add("C")
        grupo.enviar("A", "Levo a bola")
        grupo.enviar("B", "Até lá")
        esperado = (("A", "Levo a bola"), ("B", "Até lá"))
        for pessoa in ("A", "B"):
            self.assertEqual(grupo.abrir(pessoa), esperado)
        self.assertEqual(outro.abrir("C"), ())
        grupo.participantes.remove("B")
        for pessoa in ("B", "C"):
            with self.assertRaises(PermissionError):
                grupo.abrir(pessoa)
            with self.assertRaises(PermissionError):
                grupo.enviar(pessoa, "Oi")
        with self.assertRaises(ValueError):
            grupo.enviar("A", " ")
        self.assertEqual(grupo.abrir("A"), esperado)


if __name__ == "__main__":
    unittest.main()
